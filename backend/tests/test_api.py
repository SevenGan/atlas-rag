from fastapi.testclient import TestClient

from app.main import app, get_rag


class FakeRAG:
    def readiness(self):
        return {"chroma": True, "ollama": True}

    def stats(self):
        return {"documents": 2, "chunks": 8, "collection": "test"}

    def stream_answer(self, question):
        yield '{"event":"token","text":"Thirty days."}\n'
        yield '{"event":"sources","items":[]}\n'
        yield '{"event":"done"}\n'

    def clear(self):
        return None


app.dependency_overrides[get_rag] = lambda: FakeRAG()
client = TestClient(app)


def test_liveness():
    assert client.get("/api/health/live").json() == {"status": "ok"}


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ready"


def test_stats():
    response = client.get("/api/stats")
    assert response.status_code == 200
    assert response.json()["chunks"] == 8


def test_stream():
    response = client.post("/api/chat/stream", json={"question": "What is the return policy?"})
    assert response.status_code == 200
    assert "Thirty days" in response.text


def test_short_question_is_rejected():
    response = client.post("/api/chat/stream", json={"question": "?"})
    assert response.status_code == 422

