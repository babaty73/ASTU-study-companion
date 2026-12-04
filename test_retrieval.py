import os
from dotenv import load_dotenv

from llama_index.core import StorageContext, load_index_from_storage
from llama_index.embeddings.google_genai import GoogleGenAIEmbedding

# Load API key
load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

# Configure the same embedding model used to build the index
embed_model = GoogleGenAIEmbedding(
    model_name="gemini-embedding-2-preview",
    api_key=api_key,
    embed_batch_size=1
)

# Load the saved index
storage_context = StorageContext.from_defaults(
    persist_dir="./storage"
)

index = load_index_from_storage(
    storage_context,
    embed_model=embed_model
)

# Create a retriever
retriever = index.as_retriever(
    similarity_top_k=3
)

# Ask a question
question = "What are the three main categories of traffic studies?"

# Retrieve relevant chunks
results = retriever.retrieve(question)

print("\n--- Retrieved Passages ---")

for i, result in enumerate(results, start=1):
    print(f"\nPassage {i}:")
    print(result.text)
    print("Similarity score:", result.score)