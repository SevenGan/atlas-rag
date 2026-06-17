from pathlib import Path

from docx import Document as WordDocument
from langchain_core.documents import Document
from pypdf import PdfReader

SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".md", ".txt"}


def load_file(path: Path) -> list[Document]:
    suffix = path.suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"Unsupported file type: {suffix}")

    if suffix == ".pdf":
        documents = []
        for page_number, page in enumerate(PdfReader(path).pages, start=1):
            text = page.extract_text() or ""
            if text.strip():
                documents.append(
                    Document(
                        page_content=text,
                        metadata={"filename": path.name, "page": page_number},
                    )
                )
        return documents

    if suffix == ".docx":
        text = "\n".join(
            paragraph.text
            for paragraph in WordDocument(path).paragraphs
            if paragraph.text.strip()
        )
    else:
        text = path.read_text(encoding="utf-8")

    return [Document(page_content=text, metadata={"filename": path.name})]

