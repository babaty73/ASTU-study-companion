from google import genai
from google.genai import types
from langchain_google_genai import ChatGoogleGenerativeAI
from ..config import settings

client = genai.Client(api_key=settings.google_api_key)

def embed_text(text: str) -> list[float]:
    result = client.models.embed_content(
        model=settings.gemini_embedding_model,
        contents=text,
        config=types.EmbedContentConfig(output_dimensionality=settings.embedding_dimensions),
    )
    return list(result.embeddings[0].values)

def chat_model():
    return ChatGoogleGenerativeAI(model=settings.gemini_chat_model, google_api_key=settings.google_api_key, temperature=0.2)
