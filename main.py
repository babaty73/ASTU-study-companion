
import os
from dotenv import load_dotenv

from llama_index.llms.google_genai import GoogleGenAI
from llama_index.embeddings.google_genai import GoogleGenAIEmbedding

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY not found in .env")

# 1. Configure Gemini LLM
llm = GoogleGenAI(
    model="gemini-3.5-flash-lite",
    api_key=api_key
)

# 2. Configure Gemini embeddings
embed_model = GoogleGenAIEmbedding(
    model_name="gemini-embedding-2-preview",
    api_key=api_key,
    embed_batch_size=1
)

# 3. Test text generation
print("\nTesting Gemini LLM...")

response = llm.complete("Explain RAG in two sentences.")

print("\n--- Gemini Response ---")
print(response)

# 4. Test embeddings
print("\nTesting Gemini embeddings...")

embedding = embed_model.get_text_embedding("Civil engineering")

print("Embedding dimensions:", len(embedding))
print("First five values:", embedding[:5])

print("\nBoth tests completed.")
