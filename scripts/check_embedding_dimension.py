import os
from google import genai
from google.genai import types
client = genai.Client(api_key=os.environ["GOOGLE_API_KEY"])
model = os.getenv("GEMINI_EMBEDDING_MODEL", "gemini-embedding-2-preview")
result = client.models.embed_content(model=model, contents="dimension check", config=types.EmbedContentConfig(output_dimensionality=int(os.getenv("EMBEDDING_DIMENSIONS", "3072"))))
print("Embedding dimensions:", len(result.embeddings[0].values))
