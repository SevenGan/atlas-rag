from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "AtlasRAG"
    app_env: str = "production"
    ollama_base_url: str = "http://ollama:11434"
    ollama_chat_model: str = "qwen3:8b"
    ollama_embed_model: str = "nomic-embed-text"
    chroma_host: str = "chroma"
    chroma_port: int = 8000
    chroma_collection: str = "atlas_business_knowledge"
    retrieval_k: int = 5
    chunk_size: int = 900
    chunk_overlap: int = 140
    max_upload_mb: int = 25
    upload_dir: Path = Path("/app/data/uploads")
    demo_dir: Path = Path("/app/data/demo")

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


@lru_cache
def get_settings() -> Settings:
    return Settings()

