"""Shared test setup: offline model loading, isolated order storage, no real Gemini calls."""

import os
import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))
os.chdir(BACKEND_DIR)  # config resolves .env and data paths relative to the backend folder

# Never download models during tests; use the locally cached MiniLM.
os.environ.setdefault("HF_HUB_OFFLINE", "1")
os.environ.setdefault("TRANSFORMERS_OFFLINE", "1")


@pytest.fixture
def orders_file(tmp_path, monkeypatch):
    """Points order storage at a temp file so tests never touch backend/data/orders.json."""

    import orders

    path = tmp_path / "orders.json"
    monkeypatch.setattr(orders, "ORDERS_FILE", path)
    return path


@pytest.fixture
def no_gemini(monkeypatch):
    """Fails loudly if any code path tries to reach the real Gemini API."""

    import rag
    import vision

    def forbidden():
        raise AssertionError("Tests must not call the real Gemini API.")

    monkeypatch.setattr(rag, "_create_client", forbidden)
    monkeypatch.setattr(vision, "_create_client", forbidden)


@pytest.fixture
def client(orders_file, no_gemini):
    from fastapi.testclient import TestClient

    from main import app

    return TestClient(app)
