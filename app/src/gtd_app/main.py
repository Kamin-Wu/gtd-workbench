from __future__ import annotations

import os

import uvicorn

from .api import create_app
from .config import app_data_dir

_LOOPBACK_HOSTS = {"127.0.0.1", "localhost", "::1"}


def _web_settings() -> tuple[str, int, str | None]:
    host = os.environ.get("GTD_HOST", "127.0.0.1")
    port = int(os.environ.get("GTD_PORT", "8765"))
    token = os.environ.get("GTD_TOKEN") or None
    if host not in _LOOPBACK_HOSTS and not token:
        raise RuntimeError(
            "Binding GTD_HOST to a non-loopback address requires GTD_TOKEN; "
            "set GTD_TOKEN to a long random secret before exposing the web UI."
        )
    return host, port, token


_host, _port, _token = _web_settings()
app = create_app(token=_token, data_dir=app_data_dir())


if __name__ == "__main__":
    uvicorn.run(
        app,
        host=_host,
        port=_port,
        log_level=os.environ.get("GTD_LOG_LEVEL", "info"),
    )
