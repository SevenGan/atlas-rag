from __future__ import annotations

import hashlib
import json
import re
from collections.abc import Iterator
from contextlib import suppress
from pathlib import Path

import chromadb
import httpx
from langchain_chroma import Chroma
from langchain_core.documents import Document
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_ollama import ChatOllama, OllamaEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.config import Settings
from app.loaders import load_file

SYSTEM_PROMPT = """You are Atlas, a careful business knowledge assistant.
Use only the supplied context. If the answer is absent, clearly say the knowledge base
does not contain enough information. Do not invent policies, prices, dates, or contacts.
Answer in the same language as the user's question. Be concise and practical.
Reference supporting sources with [1], [2], etc.

CONTEXT
{context}
"""


class RAGService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self.client = chromadb.HttpClient(
            host=settings.chroma_host,
            port=settings.chroma_port,
        )
        self.embeddings = OllamaEmbeddings(
            model=settings.ollama_embed_model,
            base_url=settings.ollama_base_url,
        )
        self.store = Chroma(
            client=self.client,
            collection_name=settings.chroma_collection,
            embedding_function=self.embeddings,
            collection_metadata={"hnsw:space": "cosine"},
        )
        self.llm = ChatOllama(
            model=settings.ollama_chat_model,
            base_url=settings.ollama_base_url,
            temperature=0.1,
            num_ctx=8192,
            reasoning=False,
        )
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.chunk_size,
            chunk_overlap=settings.chunk_overlap,
            add_start_index=True,
            separators=["\n## ", "\n### ", "\n\n", "\n", ". ", " ", ""],
        )

    def readiness(self) -> dict[str, bool]:
        chroma_ready = False
        ollama_ready = False
        with suppress(Exception):
            chroma_ready = self.client.heartbeat() > 0
        with suppress(Exception):
            response = httpx.get(f"{self.settings.ollama_base_url}/api/tags", timeout=2)
            ollama_ready = response.is_success
        return {"chroma": chroma_ready, "ollama": ollama_ready}

    def ingest(self, paths: list[Path]) -> dict:
        raw_documents: list[Document] = []
        filenames = []
        for path in paths:
            loaded = load_file(path)
            if loaded:
                raw_documents.extend(loaded)
                filenames.append(path.name)

        chunks = self.splitter.split_documents(raw_documents)
        ids = []
        for chunk in chunks:
            fingerprint = "|".join(
                [
                    chunk.metadata.get("filename", ""),
                    str(chunk.metadata.get("page", "")),
                    str(chunk.metadata.get("start_index", "")),
                    chunk.page_content,
                ]
            )
            ids.append(hashlib.sha256(fingerprint.encode()).hexdigest())

        if chunks:
            self.store.add_documents(chunks, ids=ids)
        return {"files": len(filenames), "chunks": len(chunks), "filenames": filenames}

    def retrieve(self, question: str) -> list[tuple[Document, float]]:
        results = self.store.similarity_search_with_relevance_scores(
            question,
            k=self.settings.retrieval_k,
        )
        return [(document, score) for document, score in results if score >= 0.12]

    def stream_answer(self, question: str) -> Iterator[str]:
        retrieved = self.retrieve(question)
        if not retrieved:
            yield self._event(
                "token",
                {"text": "The knowledge base does not contain enough relevant information."},
            )
            yield self._event("sources", {"items": []})
            yield self._event("done", {})
            return

        context_parts = []
        sources = []
        for index, (document, score) in enumerate(retrieved, start=1):
            page = document.metadata.get("page")
            label = document.metadata.get("filename", "Unknown document")
            page_label = f", page {page}" if page else ""
            context_parts.append(f"[{index}] {label}{page_label}\n{document.page_content}")
            sources.append(
                {
                    "id": index,
                    "filename": label,
                    "page": page,
                    "excerpt": " ".join(document.page_content.split())[:280],
                    "score": round(max(0.0, min(1.0, score)), 3),
                }
            )

        messages = [
            SystemMessage(content=SYSTEM_PROMPT.format(context="\n\n".join(context_parts))),
            HumanMessage(content=question),
        ]
        answer_parts = []
        for chunk in self.llm.stream(messages):
            text = str(chunk.content)
            if text:
                answer_parts.append(text)
                yield self._event("token", {"text": text})
        cited_ids = {
            int(match)
            for match in re.findall(r"\[(\d+)\]", "".join(answer_parts))
            if int(match) <= len(sources)
        }
        visible_sources = [source for source in sources if source["id"] in cited_ids]
        yield self._event("sources", {"items": visible_sources or sources[:3]})
        yield self._event("done", {})

    def stats(self) -> dict:
        collection = self.store._collection
        count = collection.count()
        result = collection.get(include=["metadatas"])
        filenames = {
            item.get("filename")
            for item in result.get("metadatas", [])
            if item and item.get("filename")
        }
        return {
            "documents": len(filenames),
            "chunks": count,
            "collection": self.settings.chroma_collection,
        }

    def clear(self) -> None:
        with suppress(Exception):
            self.client.delete_collection(self.settings.chroma_collection)
        self.store = Chroma(
            client=self.client,
            collection_name=self.settings.chroma_collection,
            embedding_function=self.embeddings,
            collection_metadata={"hnsw:space": "cosine"},
        )

    @staticmethod
    def _event(event: str, data: dict) -> str:
        return json.dumps({"event": event, **data}, ensure_ascii=False) + "\n"
