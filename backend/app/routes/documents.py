import hashlib, io, logging
from datetime import datetime, timezone
from bson import ObjectId
import cloudinary, cloudinary.uploader
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from pypdf import PdfReader
from llama_index.core import Document
from llama_index.core.node_parser import SentenceSplitter
from ..config import settings
from ..database import db
from ..security import current_user
from ..services.ai import embed_text

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/documents", tags=["documents"])
cloudinary.config(cloud_name=settings.cloudinary_cloud_name, api_key=settings.cloudinary_api_key, api_secret=settings.cloudinary_api_secret, secure=True)

@router.get("")
async def list_documents(user=Depends(current_user)):
    rows = await db.documents.find({"owner_id": str(user["_id"])}).sort("created_at", -1).to_list(100)
    return [{"id": str(d["_id"]), "filename": d["filename"], "status": d["status"], "page_count": d.get("page_count"), "chunk_count": d.get("chunk_count", 0), "created_at": d["created_at"]} for d in rows]

@router.post("")
async def upload_pdf(file: UploadFile = File(...), user=Depends(current_user)):
    owner = str(user["_id"])
    if not file.filename or not file.filename.lower().endswith(".pdf") or file.content_type not in ("application/pdf", "application/octet-stream"):
        raise HTTPException(415, "Only PDF files are supported")
    raw = await file.read(settings.max_upload_mb * 1024 * 1024 + 1)
    if len(raw) > settings.max_upload_mb * 1024 * 1024: raise HTTPException(413, "PDF exceeds the upload size limit")
    if not raw.startswith(b"%PDF-"): raise HTTPException(415, "The uploaded file is not a valid PDF")
    digest = hashlib.sha256(raw).hexdigest()
    if await db.documents.find_one({"owner_id": owner, "sha256": digest}): raise HTTPException(409, "You have already uploaded this PDF")
    try:
        reader = PdfReader(io.BytesIO(raw))
        if reader.is_encrypted: raise ValueError("Encrypted PDFs are not supported")
        if len(reader.pages) == 0 or len(reader.pages) > settings.max_pdf_pages: raise ValueError("PDF page count is outside the allowed range")
        page_docs = []
        for i, page in enumerate(reader.pages, 1):
            text = page.extract_text() or ""
            if text.strip(): page_docs.append(Document(text=text, metadata={"page_number": i}))
        if not page_docs: raise ValueError("No extractable text found. Scanned PDFs are not supported yet.")
    except Exception as exc:
        raise HTTPException(422, str(exc) if isinstance(exc, ValueError) else "Could not read this PDF")
    now = datetime.now(timezone.utc)
    doc = {"owner_id": owner, "filename": file.filename[:180], "sha256": digest, "mime_type": "application/pdf", "size_bytes": len(raw), "page_count": len(reader.pages), "status": "processing", "chunk_count": 0, "created_at": now}
    ins = await db.documents.insert_one(doc); did = str(ins.inserted_id)
    try:
        uploaded = cloudinary.uploader.upload(io.BytesIO(raw), resource_type="raw", type="authenticated", folder=f"astu-private/{owner}", public_id=f"{did}.pdf", overwrite=False)
        await db.documents.update_one({"_id": ins.inserted_id, "owner_id": owner}, {"$set": {"storage_public_id": uploaded["public_id"], "storage_resource_type": "raw"}})
        splitter = SentenceSplitter(chunk_size=settings.chunk_size, chunk_overlap=settings.chunk_overlap)
        nodes = splitter.get_nodes_from_documents(page_docs)
        records = []
        for i, node in enumerate(nodes):
            text = node.get_content().strip()
            if not text: continue
            records.append({"owner_id": owner, "document_id": did, "text": text, "embedding": embed_text(text), "page_number": node.metadata.get("page_number"), "chunk_index": i, "status": "processed", "created_at": now})
        if not records: raise ValueError("No usable text chunks were produced")
        await db.chunks.insert_many(records, ordered=True)
        await db.documents.update_one({"_id": ins.inserted_id, "owner_id": owner}, {"$set": {"status": "processed", "chunk_count": len(records), "processed_at": datetime.now(timezone.utc)}})
    except Exception:
        logger.exception("PDF processing failed for document %s", did)
        await db.chunks.delete_many({"owner_id": owner, "document_id": did})
        await db.documents.update_one({"_id": ins.inserted_id, "owner_id": owner}, {"$set": {"status": "failed", "error_code": "PROCESSING_FAILED"}})
        raise HTTPException(502, "PDF was received but processing failed. Check the Render logs for the document-processing error, then retry.")
    return {"id": did, "filename": doc["filename"], "status": "processed", "page_count": doc["page_count"], "chunk_count": len(records)}

@router.delete("/{document_id}")
async def delete_document(document_id: str, user=Depends(current_user)):
    if not ObjectId.is_valid(document_id): raise HTTPException(404, "Document not found")
    owner = str(user["_id"]); doc = await db.documents.find_one({"_id": ObjectId(document_id), "owner_id": owner})
    if not doc: raise HTTPException(404, "Document not found")
    await db.documents.update_one({"_id": doc["_id"], "owner_id": owner}, {"$set": {"status": "deleting"}})
    await db.chunks.delete_many({"owner_id": owner, "document_id": document_id})
    if doc.get("storage_public_id"):
        try: cloudinary.uploader.destroy(doc["storage_public_id"], resource_type="raw", type="authenticated", invalidate=True)
        except Exception: raise HTTPException(502, "Document chunks removed; original-file cleanup will need administrator attention")
    await db.documents.delete_one({"_id": doc["_id"], "owner_id": owner})
    return {"deleted": True}
