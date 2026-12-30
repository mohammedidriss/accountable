from app.main import app
from fastapi.testclient import TestClient


def test_health_says_ok():
    response = TestClient(app, base_url="http://localhost").get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
