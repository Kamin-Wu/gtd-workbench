from __future__ import annotations

import os
import sys
from pathlib import Path

APP_NAME = "GTD Workbench"
APP_DISPLAY_NAME = "GTD 工作台"
BUNDLE_ID = "com.kamin.gtd"


def app_data_dir() -> Path:
    """Return the per-user data directory, creating it if needed."""
    override = os.environ.get("GTD_DATA_DIR")
    if override:
        base = Path(override).expanduser().resolve()
    elif sys.platform == "darwin":
        base = Path.home() / "Library" / "Application Support" / APP_NAME
    elif os.name == "nt":
        base = Path(os.environ.get("APPDATA", str(Path.home()))) / APP_NAME
    else:
        base = Path.home() / ".local" / "share" / APP_NAME
    base.mkdir(parents=True, exist_ok=True)
    return base


def db_path() -> Path:
    return app_data_dir() / "gtd.sqlite"


def resource_dir() -> Path:
    """Directory that contains bundled resources (web/, assets/)."""
    frozen = getattr(sys, "_MEIPASS", None)
    if frozen:
        return Path(frozen)
    return Path(__file__).resolve().parents[2]
