from motor.motor_asyncio import AsyncIOMotorClient
from .config import settings

client = AsyncIOMotorClient(settings.mongodb_uri, serverSelectionTimeoutMS=10000)
db = client[settings.mongodb_database]

async def ensure_indexes():
    await db.users.create_index("email", unique=True)
    await db.documents.create_index([("owner_id", 1), ("created_at", -1)])
    await db.documents.create_index([("owner_id", 1), ("sha256", 1)], unique=True)
    await db.chunks.create_index([("owner_id", 1), ("document_id", 1), ("chunk_index", 1)], unique=True)
    await db.conversations.create_index([("owner_id", 1), ("updated_at", -1)])
    await db.messages.create_index([("owner_id", 1), ("conversation_id", 1), ("created_at", 1)])
