"""Entry point for the packaged GTD 工作台 desktop app."""

from __future__ import annotations

import os
import sys
import traceback
from pathlib import Path


def _write_startup_error(text: str) -> None:
    """Best-effort error log for failures that happen before the launcher starts."""
    candidates: list[Path] = []
    env_dir = os.environ.get("GTD_DATA_DIR")
    if env_dir:
        candidates.append(Path(env_dir))
    if getattr(sys, "frozen", False):
        root = Path(sys.executable).resolve().parent
        candidates.extend([root / "data", root])
    candidates.append(Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "GTD Workbench")
    for base in candidates:
        try:
            base.mkdir(parents=True, exist_ok=True)
            (base / "error.log").write_text(text, encoding="utf-8")
            return
        except OSError:
            continue


def main() -> int:
    try:
        from gtd_app.launcher import main as run
    except BaseException:
        _write_startup_error(traceback.format_exc())
        return 1
    return run()


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except SystemExit:
        raise
    except BaseException:
        _write_startup_error(traceback.format_exc())
        raise SystemExit(1)
