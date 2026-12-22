from __future__ import annotations

import importlib
import sys
from pathlib import Path

import pytest


def _load_main(monkeypatch, tmp_path: Path, host: str, token: str | None):
    monkeypatch.setenv("GTD_DATA_DIR", str(tmp_path / "data"))
    monkeypatch.setenv("GTD_HOST", host)
    if token is None:
        monkeypatch.delenv("GTD_TOKEN", raising=False)
    else:
        monkeypatch.setenv("GTD_TOKEN", token)
    sys.modules.pop("gtd_app.main", None)
    return importlib.import_module("gtd_app.main")


def test_web_host_requires_token(monkeypatch, tmp_path: Path) -> None:
    with pytest.raises(RuntimeError, match="GTD_TOKEN"):
        _load_main(monkeypatch, tmp_path, "0.0.0.0", None)


def test_loopback_web_host_allows_no_token(monkeypatch, tmp_path: Path) -> None:
    module = _load_main(monkeypatch, tmp_path, "127.0.0.1", None)
    assert module._host == "127.0.0.1"
    assert module._token is None


def test_public_web_host_accepts_token(monkeypatch, tmp_path: Path) -> None:
    module = _load_main(monkeypatch, tmp_path, "0.0.0.0", "secret-token")
    assert module._host == "0.0.0.0"
    assert module._token == "secret-token"
