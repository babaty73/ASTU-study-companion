from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    mongodb_uri: str
    mongodb_database: str = "astu_study_companion"
    jwt_secret: str
    jwt_expire_minutes: int = 60
    frontend_origin: str = "http://localhost:3000"
    google_api_key: str
    gemini_chat_model: str = "gemini-3.5-flash-lite"
    gemini_embedding_model: str = "gemini-embedding-2-preview"
    embedding_dimensions: int = 3072
    atlas_vector_index: str = "study_chunks_vector_index"
    cloudinary_cloud_name: str
    cloudinary_api_key: str
    cloudinary_api_secret: str
    max_upload_mb: int = 15
    max_pdf_pages: int = 300
    chunk_size: int = 512
    chunk_overlap: int = 50
    top_k: int = 5
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
