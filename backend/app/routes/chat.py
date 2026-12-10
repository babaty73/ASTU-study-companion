from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from ..database import db
from ..schemas import ChatInput
from ..security import current_user
from ..services.agent import run_agent
from ..services.retrieval import search_chunks

router = APIRouter(prefix="/api/chat", tags=["chat"])

@router.post("")
async def chat(data: ChatInput, user=Depends(current_user)):
    owner = str(user["_id"]); now = datetime.now(timezone.utc)
    if data.conversation_id:
        if not ObjectId.is_valid(data.conversation_id): raise HTTPException(404, "Conversation not found")
        conv = await db.conversations.find_one({"_id": ObjectId(data.conversation_id), "owner_id": owner})
        if not conv: raise HTTPException(404, "Conversation not found")
        cid = data.conversation_id
    else:
        title = data.message.strip().replace("\n", " ")[:65]
        result = await db.conversations.insert_one({"owner_id": owner, "title": title or "New conversation", "created_at": now, "updated_at": now})
        cid = str(result.inserted_id)
    await db.messages.insert_one({"owner_id": owner, "conversation_id": cid, "role": "user", "content": data.message, "created_at": now})
    try:
        history_docs = await db.messages.find({"owner_id": owner, "conversation_id": cid}).sort("created_at", 1).to_list(81)
        history = [{"role": m["role"], "content": m["content"]} for m in history_docs[:-1]]
        answer = await run_agent(owner, data.message, history)
        hits = await search_chunks(owner, data.message, limit=3)
        sources = []
        for hit in hits:
            doc = await db.documents.find_one({"_id": ObjectId(hit["document_id"]), "owner_id": owner})
            if doc: sources.append({"document_id": hit["document_id"], "filename": doc["filename"], "page": hit.get("page_number")})
    except Exception:
        raise HTTPException(502, "The AI service is temporarily unavailable. Your question was saved; please retry.")
    await db.messages.insert_one({"owner_id": owner, "conversation_id": cid, "role": "assistant", "content": answer, "sources": sources, "created_at": datetime.now(timezone.utc)})
    await db.conversations.update_one({"_id": ObjectId(cid), "owner_id": owner}, {"$set": {"updated_at": datetime.now(timezone.utc)}})
    return {"conversation_id": cid, "answer": answer, "sources": sources}
