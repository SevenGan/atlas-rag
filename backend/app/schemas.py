from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str = Field(min_length=3, max_length=2000)


class Source(BaseModel):
    id: int
    filename: str
    page: int | None = None
    excerpt: str
    score: float


class Stats(BaseModel):
    documents: int
    chunks: int
    collection: str


class IngestResult(BaseModel):
    files: int
    chunks: int
    filenames: list[str]

