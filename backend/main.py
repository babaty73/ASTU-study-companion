
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from llama_index.core import (
    StorageContext,
    load_index_from_storage
)
from llama_index.llms.google_genai import GoogleGenAI
from llama_index.embeddings.google_genai import GoogleGenAIEmbedding
from llama_index.core.query_engine import RetrieverQueryEngine


# 1. Project configuration
BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found in .env")


# 2. Initialize Gemini
llm = GoogleGenAI(
    model="gemini-3.5-flash-lite",
    api_key=api_key
)

embed_model = GoogleGenAIEmbedding(
    model_name="gemini-embedding-2-preview",
    api_key=api_key,
    embed_batch_size=1
)


# 3. Load the existing vector index
storage_context = StorageContext.from_defaults(
    persist_dir=str(BASE_DIR / "storage")
)

index = load_index_from_storage(
    storage_context,
    embed_model=embed_model
)

retriever = index.as_retriever(
    similarity_top_k=3
)

query_engine = RetrieverQueryEngine.from_args(
    retriever=retriever,
    llm=llm
)


# 4. Create the FastAPI application
app = FastAPI(
    title="ASTU Study Assistant API",
    description="AI-powered assistant for ASTU lecture notes"
)


# 5. Allow the Next.js frontend to communicate with this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "https://astu-study-companion.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# 6. Define the request structure
class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


# 7. Health-check endpoint
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "message": "ASTU Study Assistant API is running"
    }


# 8. Chat endpoint
@app.post("/api/chat")
def chat(request: ChatRequest):

    try:
        response = query_engine.query(request.question)

        sources = []

        for source in response.source_nodes:
            metadata = source.node.metadata

            sources.append({
                "file": metadata.get("file_name"),
                "page": metadata.get("page_label"),
                "score": source.score
            })

        return {
            "question": request.question,
            "answer": str(response),
            "sources": sources
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Something went wrong while generating the answer."
        )
