from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Annotated

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from app.config import Settings, get_settings
from app.loaders import SUPPORTED_EXTENSIONS
from app.rag import RAGService
from app.schemas import ChatRequest, IngestResult, Stats

app = FastAPI(
    title="AtlasRAG API",
    version="1.0.0",
    description="Private business knowledge assistant powered by LangChain, ChromaDB, and Ollama.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:8080"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@lru_cache
def get_rag() -> RAGService:
    return RAGService(get_settings())


RAGDep = Annotated[RAGService, Depends(get_rag)]
SettingsDep = Annotated[Settings, Depends(get_settings)]
FilesDep = Annotated[list[UploadFile], File()]


@app.get("/api/health/live")
def liveness() -> dict:
    return {"status": "ok"}


@app.get("/api/health")
def health(rag: RAGDep) -> dict:
    services = rag.readiness()
    return {
        "status": "ready" if all(services.values()) else "degraded",
        "services": services,
    }


@app.get("/api/stats", response_model=Stats)
def stats(rag: RAGDep) -> dict:
    return rag.stats()


@app.post("/api/documents", response_model=IngestResult)
async def upload_documents(
    files: FilesDep,
    settings: SettingsDep,
    rag: RAGDep,
) -> dict:
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    paths: list[Path] = []
    try:
        for upload in files:
            filename = Path(upload.filename or "document").name
            if Path(filename).suffix.lower() not in SUPPORTED_EXTENSIONS:
                raise HTTPException(status_code=400, detail=f"Unsupported file: {filename}")

            path = settings.upload_dir / filename
            size = 0
            with path.open("wb") as target:
                while content := await upload.read(1024 * 1024):
                    size += len(content)
                    if size > settings.max_upload_mb * 1024 * 1024:
                        path.unlink(missing_ok=True)
                        raise HTTPException(
                            status_code=413,
                            detail=f"{filename} exceeds {settings.max_upload_mb} MB",
                        )
                    target.write(content)
            paths.append(path)
        return rag.ingest(paths)
    finally:
        for upload in files:
            await upload.close()


@app.post("/api/demo", response_model=IngestResult)
def load_demo(
    settings: SettingsDep,
    rag: RAGDep,
) -> dict:
    paths = sorted(settings.demo_dir.glob("*.md"))
    if not paths:
        raise HTTPException(status_code=404, detail="Demo documents are missing")
    return rag.ingest(paths)


@app.post("/api/chat/stream")
def chat(payload: ChatRequest, rag: RAGDep) -> StreamingResponse:
    return StreamingResponse(
        rag.stream_answer(payload.question),
        media_type="application/x-ndjson",
        headers={"X-Accel-Buffering": "no", "Cache-Control": "no-cache"},
    )


@app.delete("/api/knowledge")
def clear(rag: RAGDep) -> dict:
    rag.clear()
    return {"message": "Knowledge base cleared"}
