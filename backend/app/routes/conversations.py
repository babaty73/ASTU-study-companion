from datetime import datetime, timezone
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from ..database import db
from ..security import current_user

router = APIRouter(prefix="/api/conversations", tags=["conversations"])

def oid(value):
    if not ObjectId.is_valid(value): raise HTTPException(404, "Conversation not found")
    return ObjectId(value)

@router.get("")
async def list_conversations(user=Depends(current_user)):
    rows = await db.conversations.find({"owner_id": str(user["_id"])}).sort("updated_at", -1).to_list(100)
    return [{"id": str(x["_id"]), "title": x["title"], "updated_at": x["updated_at"]} for x in rows]

@router.get("/{conversation_id}")
async def get_conversation(conversation_id: str, user=Depends(current_user)):
    owner = str(user["_id"]); conv = await db.conversations.find_one({"_id": oid(conversation_id), "owner_id": owner})
    if not conv: raise HTTPException(404, "Conversation not found")
    msgs = await db.messages.find({"conversation_id": conversation_id, "owner_id": owner}).sort("created_at", 1).to_list(500)
    return {"id": conversation_id, "title": conv["title"], "messages": [{"id": str(m["_id"]), "role": m["role"], "content": m["content"], "sources": m.get("sources", []), "created_at": m["created_at"]} for m in msgs]}

@router.delete("/{conversation_id}")
async def delete_conversation(conversation_id: str, user=Depends(current_user)):
    owner = str(user["_id"]); result = await db.conversations.delete_one({"_id": oid(conversation_id), "owner_id": owner})
    if not result.deleted_count: raise HTTPException(404, "Conversation not found")
    await db.messages.delete_many({"conversation_id": conversation_id, "owner_id": owner})
    return {"deleted": True}
