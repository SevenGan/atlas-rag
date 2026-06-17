# AtlasRAG

**A production-minded, self-hosted RAG knowledge assistant for small businesses.**

![AtlasRAG product demo](docs/demo.gif)

AtlasRAG turns policies, service catalogs, SOPs, manuals, and other internal documents into
a private AI assistant. Answers stream in real time and include traceable evidence from the
source documents.

[Watch the MP4 demo](docs/demo.mp4) · [Upwork service profile](docs/UPWORK_PROFILE.md)

## Why this repository exists

This is a client-facing portfolio project demonstrating an end-to-end RAG delivery:

- React and TypeScript product interface
- FastAPI streaming backend
- LangChain retrieval and prompt orchestration
- ChromaDB as a dedicated persistent vector service
- Local chat and embedding models through Ollama
- PDF, DOCX, Markdown, and text ingestion
- Docker Compose deployment for Linux servers
- Health checks, non-root API container, tests, linting, and smoke tests

## Architecture

```mermaid
flowchart LR
    Browser --> Nginx
    Nginx --> FastAPI
    Documents --> FastAPI
    FastAPI --> LangChain
    LangChain --> OllamaEmbeddings[Ollama embeddings]
    OllamaEmbeddings --> ChromaDB[(ChromaDB)]
    ChromaDB --> LangChain
    LangChain --> OllamaChat[Ollama chat model]
    OllamaChat -->|streaming answer + citations| Browser
```

## Linux deployment

Requirements:

- Linux x86_64
- Docker Engine 27+
- Docker Compose v2
- 8 GB RAM minimum; 16 GB recommended

```bash
cp .env.example .env
docker compose up -d --build
docker compose ps
```

The `model-init` service downloads `qwen3:8b` and `nomic-embed-text` on first launch. Open
`http://SERVER_IP:8080` after the services become healthy.

For NVIDIA GPU inference, install NVIDIA Container Toolkit and add this override:

```yaml
services:
  ollama:
    gpus: all
```

## WSL development and demo

All build and runtime commands are executed inside Ubuntu WSL:

```bash
cd /mnt/d/Document/git_rag
cp .env.example .env
chmod +x scripts/*.sh
./scripts/wsl-up.sh
```

The WSL override uses the existing GPU-enabled Ollama process on the Linux host while the web
app, API, and ChromaDB remain containerized. The helper starts Ollama on
`0.0.0.0:11434` so Linux containers can reach the WSL host; do not expose this port to an
untrusted network.

## Verification

```bash
make test
./scripts/smoke-test.sh
```

API documentation is available through the API container at `/docs`. During development it
can be exposed directly or reached from the internal Docker network.

## Supported client extensions

- SharePoint, Google Drive, Notion, website, database, and CRM connectors
- OCR for scanned PDFs and images
- Authentication, roles, multi-tenant knowledge bases, and audit logs
- Hybrid search, metadata filtering, reranking, and evaluation datasets
- Cloud deployment, backups, monitoring, and custom branding
- Customer support copilots and workflow automation

## Security notes

The default deployment keeps prompts, documents, embeddings, and model inference inside the
customer-controlled environment. Production projects should additionally configure TLS,
authentication, network policy, secret management, backups, and retention rules.

## License

MIT
