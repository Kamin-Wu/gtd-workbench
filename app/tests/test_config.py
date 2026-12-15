from __future__ import annotations

import sys
from pathlib import Path

from gtd_app import config


def test_env_override(tmp_path: Path, monkeypatch) -> None:
    target = tmp_path / "custom-data"
    monkeypatch.setenv("GTD_DATA_DIR", str(target))
    assert config.app_data_dir() == target.resolve()
    assert target.is_dir()


def test_windows_portable_data(tmp_path: Path, monkeypatch) -> None:
    exe = tmp_path / "GTD Workbench.exe"
    exe.write_text("", encoding="utf-8")
    (tmp_path / "data").mkdir()
    monkeypatch.setattr(sys, "platform", "win32")
    monkeypatch.setattr(sys, "frozen", True, raising=False)
    monkeypatch.setattr(sys, "executable", str(exe))
    monkeypatch.delenv("GTD_DATA_DIR", raising=False)
    monkeypatch.delenv("GTD_PORTABLE", raising=False)
    monkeypatch.setenv("LOCALAPPDATA", str(tmp_path / "localappdata"))
    assert config.app_data_dir() == tmp_path / "data"


def test_windows_localappdata_fallback(tmp_path: Path, monkeypatch) -> None:
    exe = tmp_path / "GTD Workbench.exe"
    exe.write_text("", encoding="utf-8")
    monkeypatch.setattr(sys, "platform", "win32")
    monkeypatch.setattr(sys, "frozen", True, raising=False)
    monkeypatch.setattr(sys, "executable", str(exe))
    monkeypatch.delenv("GTD_DATA_DIR", raising=False)
    monkeypatch.delenv("GTD_PORTABLE", raising=False)
    local = tmp_path / "localappdata"
    monkeypatch.setenv("LOCALAPPDATA", str(local))
    assert config.app_data_dir() == local / config.APP_NAME
