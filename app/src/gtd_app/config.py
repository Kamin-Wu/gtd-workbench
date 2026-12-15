from __future__ import annotations

import os
import sys
from pathlib import Path

APP_NAME = "GTD Workbench"
APP_DISPLAY_NAME = "GTD 工作台"
BUNDLE_ID = "com.kamin.gtd"


def _frozen_root() -> Path | None:
    """Directory containing the running executable when frozen."""
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return None


def _portable_data_dir() -> Path | None:
    root = _frozen_root()
    if root is None:
        return None
    if (
        os.environ.get("GTD_PORTABLE") == "1"
        or (root / "portable.flag").exists()
        or (root / "data").is_dir()
    ):
        return root / "data"
    return None


def _writable(path: Path) -> bool:
    try:
        path.mkdir(parents=True, exist_ok=True)
        probe = path / ".write-test"
        probe.write_text("ok", encoding="utf-8")
        probe.unlink()
        return True
    except OSError:
        return False


def app_data_dir() -> Path:
    """Return the per-user data directory, creating it if needed."""
    override = os.environ.get("GTD_DATA_DIR")
    if override:
        base = Path(override).expanduser().resolve()
        base.mkdir(parents=True, exist_ok=True)
        return base

    if sys.platform == "win32":
        portable = _portable_data_dir()
        if portable is not None and _writable(portable):
            return portable
        base = Path(
            os.environ.get("LOCALAPPDATA", str(Path.home() / "AppData" / "Local"))
        ) / APP_NAME
    elif sys.platform == "darwin":
        base = Path.home() / "Library" / "Application Support" / APP_NAME
    else:
        base = Path.home() / ".local" / "share" / APP_NAME

    if not _writable(base):
        # Last resort: keep the app usable even on locked-down machines.
        fallback = Path.home() / f".{APP_NAME.lower().replace(' ', '-')}"
        fallback.mkdir(parents=True, exist_ok=True)
        return fallback
    return base


def db_path() -> Path:
    return app_data_dir() / "gtd.sqlite"


def resource_dir() -> Path:
    """Directory that contains bundled resources (web/, assets/)."""
    frozen = getattr(sys, "_MEIPASS", None)
    if frozen:
        return Path(frozen)
    return Path(__file__).resolve().parents[2]
