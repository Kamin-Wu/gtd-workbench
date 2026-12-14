from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from gtd_app.api import create_app


@pytest.fixture()
def data_dir(tmp_path: Path) -> Path:
    return tmp_path / "data"


@pytest.fixture()
def client(data_dir: Path) -> TestClient:
    return TestClient(create_app(token=None, data_dir=data_dir))
