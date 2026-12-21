"""Per-user Windows start-up entry (Startup folder, no registry, no admin)."""
from __future__ import annotations

import os
import sys
from pathlib import Path

STARTUP_FILENAME = "GTD Workbench.cmd"


def supported() -> bool:
    return sys.platform == "win32"


def _startup_dir() -> Path:
    appdata = os.environ.get("APPDATA")
    base = Path(appdata) if appdata else Path.home() / "AppData" / "Roaming"
    return base / "Microsoft" / "Windows" / "Start Menu" / "Programs" / "Startup"


def startup_file() -> Path:
    return _startup_dir() / STARTUP_FILENAME


def _encoding() -> str:
    # cmd.exe reads Startup-folder batch files using the Windows ANSI code page.
    return "mbcs" if os.name == "nt" else "utf-8"


def _quote(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


def _launch_command() -> str:
    if getattr(sys, "frozen", False):
        return _quote(sys.executable)
    python = Path(sys.executable)
    if python.name.lower() == "python.exe":
        python = python.with_name("pythonw.exe")
    run_app = Path(__file__).resolve().parents[2] / "run_app.py"
    if run_app.exists():
        return f"{_quote(str(python))} {_quote(str(run_app))}"
    return f"{_quote(str(python))} -m gtd_app.main"


def _script_text() -> str:
    command = _launch_command().replace("%", "%%")
    return f'@echo off\r\nstart "" {command}\r\n'


def _write_script(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(_script_text().encode(_encoding()))


def status() -> dict:
    if not supported():
        return {
            "supported": False,
            "enabled": False,
            "target": "",
            "location": "",
            "message": "开机自启动仅支持 Windows 版",
        }
    path = startup_file()
    return {
        "supported": True,
        "enabled": path.exists(),
        "target": _launch_command(),
        "location": str(path),
    }


def set_enabled(enabled: bool) -> dict:
    if not supported():
        raise RuntimeError("开机自启动仅支持 Windows 版")
    path = startup_file()
    if enabled:
        _write_script(path)
    else:
        try:
            path.unlink()
        except FileNotFoundError:
            pass
    return status()


def refresh_if_enabled() -> bool:
    """Keep the Startup entry pointed at this executable (portable folder may move)."""
    if not supported():
        return False
    path = startup_file()
    if not path.exists():
        return False
    content = _script_text().encode(_encoding())
    try:
        if path.read_bytes() == content:
            return False
    except OSError:
        pass
    _write_script(path)
    return True
