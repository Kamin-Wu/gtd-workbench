from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest

from gtd_app import autostart


def _fake_windows(monkeypatch: pytest.MonkeyPatch, tmp_path: Path, name: str = "GTD Workbench.exe") -> Path:
    exe = tmp_path / name
    exe.write_text("", encoding="utf-8")
    monkeypatch.setattr(sys, "platform", "win32")
    monkeypatch.setattr(sys, "frozen", True, raising=False)
    monkeypatch.setattr(sys, "executable", str(exe))
    monkeypatch.setenv("APPDATA", str(tmp_path / "appdata"))
    return exe


def _read_script(path: Path) -> str:
    return path.read_bytes().decode("mbcs" if os.name == "nt" else "utf-8")


def test_autostart_unsupported_on_non_windows(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(sys, "platform", "linux")
    state = autostart.status()
    assert state["supported"] is False
    assert state["enabled"] is False
    with pytest.raises(RuntimeError):
        autostart.set_enabled(True)


def test_windows_autostart_enable_and_disable(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    exe = _fake_windows(monkeypatch, tmp_path)
    assert autostart.supported() is True
    before = autostart.status()
    assert before["supported"] is True
    assert before["enabled"] is False

    enabled = autostart.set_enabled(True)
    assert enabled["enabled"] is True
    path = Path(enabled["location"])
    assert path.name == autostart.STARTUP_FILENAME
    assert path.parent.name == "Startup"
    content = _read_script(path)
    assert content.startswith("@echo off")
    assert f'start "" "{exe}"' in content
    assert autostart.refresh_if_enabled() is False

    disabled = autostart.set_enabled(False)
    assert disabled["enabled"] is False
    assert not path.exists()


def test_windows_autostart_refreshes_moved_portable_folder(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    old_exe = _fake_windows(monkeypatch, tmp_path)
    autostart.set_enabled(True)
    moved = tmp_path / "moved" / "GTD Workbench.exe"
    moved.parent.mkdir()
    moved.write_text("", encoding="utf-8")
    monkeypatch.setattr(sys, "executable", str(moved))

    assert autostart.refresh_if_enabled() is True
    content = _read_script(autostart.startup_file())
    assert str(moved) in content
    assert str(old_exe) not in content

    # A second refresh with the same target is a no-op.
    assert autostart.refresh_if_enabled() is False
