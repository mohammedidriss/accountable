import pytest
from app import config
from app.db import get_engine, metadata, writing
from app.main import app
from app.repositories import app_state
from fastapi.testclient import TestClient


@pytest.fixture(autouse=True)
def own_database(tmp_path, monkeypatch):
    """Every test has its own database and the same date, and never sees the real data."""
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))
    monkeypatch.setenv("ACCOUNTABLE_TODAY", "2026-12-29")
    assert config.ROOT not in config.database_path().parents
    yield
    get_engine().dispose()


@pytest.fixture
def sample_client():
    """The app as it starts the first time, with the sample data."""
    with TestClient(app, base_url="http://localhost") as client:
        yield client


@pytest.fixture
def client():
    """The app with no records."""
    metadata.create_all(get_engine())
    with writing(get_engine()).begin() as conn:
        app_state.mark_seeded(conn)
    with TestClient(app, base_url="http://localhost") as client:
        yield client


@pytest.fixture
def add(client):
    """Create a record and return it: `add("deals", name="Fleet", value=100)`."""

    def create(resource: str, **values) -> dict:
        response = client.post(f"/api/{resource}", json=values)
        assert response.status_code == 201, response.text
        return response.json()

    return create


@pytest.fixture
def note(add):
    """Log a note on a contact or deal."""

    def create(description: str = "A note", **values) -> dict:
        return add("activities", kind="note", description=description, **values)

    return create
