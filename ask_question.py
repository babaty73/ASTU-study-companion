import os
from dotenv import load_dotenv

from llama_index.core import (
    StorageContext,
    load_index_from_storage
)
from llama_index.core.query_engine import RetrieverQueryEngine

from llama_index.llms.google_genai import GoogleGenAI
from llama_index.embeddings.google_genai import GoogleGenAIEmbedding

# Load API key
load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found")

# Configure models
llm = GoogleGenAI(
    model="gemini-3.5-flash-lite",
    api_key=api_key
)

embed_model = GoogleGenAIEmbedding(
    model_name="gemini-embedding-2-preview",
    api_key=api_key,
    embed_batch_size=1
)

# Load saved index
storage_context = StorageContext.from_defaults(
    persist_dir="./storage"
)

index = load_index_from_storage(
    storage_context,
    embed_model=embed_model
)

# Create retriever
retriever = index.as_retriever(
    similarity_top_k=3
)

# Connect retrieval to Gemini
query_engine = RetrieverQueryEngine.from_args(
    retriever=retriever,
    llm=llm
)

# Ask a question
question = "What are the three main categories of traffic studies?"

response = query_engine.query(question)

print("\n--- AI Study Assistant ---")
print(response)