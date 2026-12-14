from __future__ import annotations

import os

import uvicorn

from .api import create_app
from .config import app_data_dir

_token = os.environ.get("GTD_TOKEN") or None
app = create_app(token=_token, data_dir=app_data_dir())


if __name__ == "__main__":
    uvicorn.run(
        app,
        host="127.0.0.1",
        port=int(os.environ.get("GTD_PORT", "8765")),
        log_level=os.environ.get("GTD_LOG_LEVEL", "info"),
    )
