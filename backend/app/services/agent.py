from langchain.agents import create_agent
from langchain.tools import tool
from bson import ObjectId
from ..database import db
from .ai import chat_model
from .retrieval import search_chunks

async def run_agent(owner_id: str, message: str, history: list[dict] | None = None):
    @tool
    async def search_my_documents(query: str) -> str:
        """Search only the authenticated student's processed private PDFs and return relevant excerpts with page references."""
        hits = await search_chunks(owner_id, query)
        if not hits:
            return "No relevant passages were found in your uploaded PDFs."
        parts = []
        for hit in hits:
            doc = await db.documents.find_one({"_id": ObjectId(hit["document_id"]), "owner_id": owner_id})
            if doc:
                parts.append(f"Document: {doc['filename']} | Page: {hit.get('page_number')}\n{hit['text']}")
        return "\n\n---\n\n".join(parts) or "No accessible passages found."

    @tool
    async def list_my_documents() -> str:
        """List the authenticated student's own PDFs and processing statuses."""
        docs = await db.documents.find({"owner_id": owner_id}, {"filename": 1, "status": 1, "page_count": 1}).sort("created_at", -1).to_list(50)
        return "\n".join(f"{d['filename']} — {d['status']} ({d.get('page_count', '?')} pages)" for d in docs) or "You have not uploaded any PDFs yet."

    system = ("You are ASTU Study Companion, a careful academic tutor. Use search_my_documents for questions about the student's lecture materials. "
              "Never claim a fact came from their PDFs unless retrieved. If no source is found, say so clearly. Explain concepts step by step, "
              "and create quizzes only from retrieved content when the student asks. Never request or expose another student's data.")
    agent = create_agent(model=chat_model(), tools=[search_my_documents, list_my_documents], system_prompt=system)
    result = await agent.ainvoke({"messages": (history or []) + [{"role": "user", "content": message}]})
    messages = result.get("messages", [])
    answer = messages[-1].content if messages else "I couldn't generate a response."
    if isinstance(answer, list):
        answer = "\n".join(str(x.get("text", "")) for x in answer if isinstance(x, dict))
    return str(answer)
