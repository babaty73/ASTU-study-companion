from bson import ObjectId
from ..database import db
from ..config import settings
from .ai import embed_text

async def search_chunks(owner_id: str, query: str, document_id: str | None = None, limit: int | None = None):
    vector = embed_text(query)
    match = {"owner_id": owner_id, "status": "processed"}
    if document_id:
        match["document_id"] = document_id
    pipeline = [
        {"$vectorSearch": {"index": settings.atlas_vector_index, "path": "embedding", "queryVector": vector,
          "numCandidates": max(50, (limit or settings.top_k) * 15), "limit": limit or settings.top_k, "filter": match}},
        {"$project": {"text": 1, "document_id": 1, "page_number": 1, "chunk_index": 1, "score": {"$meta": "vectorSearchScore"}}}
    ]
    return await db.chunks.aggregate(pipeline).to_list(length=limit or settings.top_k)
