
import os
from dotenv import load_dotenv

from llama_index.core import (
    SimpleDirectoryReader,
    VectorStoreIndex
)
from llama_index.core.node_parser import SentenceSplitter
from llama_index.embeddings.google_genai import GoogleGenAIEmbedding

# Load API key
load_dotenv()
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found")

# 1. Load the PDF
documents = SimpleDirectoryReader(
    input_dir="./data"
).load_data()

# 2. Split documents into chunks
splitter = SentenceSplitter(
    chunk_size=512,
    chunk_overlap=50
)

nodes = splitter.get_nodes_from_documents(documents)

print(f"Created {len(nodes)} chunks.")

# 3. Configure the embedding model
embed_model = GoogleGenAIEmbedding(
    model_name="gemini-embedding-2-preview",
    api_key=api_key,
    embed_batch_size=1
)

# 4. Create the vector index
print("Generating embeddings and building index...")

index = VectorStoreIndex(
    nodes,
    embed_model=embed_model
)

# 5. Save the index locally
index.storage_context.persist(
    persist_dir="./storage"
)

print("Vector index created successfully!")
print("Saved inside the storage folder.")
