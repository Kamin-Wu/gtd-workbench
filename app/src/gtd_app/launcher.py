from __future__ import annotations

import argparse
import json
import os
import secrets
import socket
import sys
import threading
import time
import traceback
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

import uvicorn

from .api import create_app
from .config import app_data_dir

APP_TITLE = "GTD 工作台"
_LOCK_HANDLE = None


def _acquire_lock(path: Path):
    """Best-effort single-instance lock (POSIX)."""
    global _LOCK_HANDLE
    path.parent.mkdir(parents=True, exist_ok=True)
    handle = open(path, "a+")
    try:
        import fcntl

        fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
    except Exception:
        handle.close()
        return None
    _LOCK_HANDLE = handle
    return handle


def _wait_health(port: int, token: str, timeout: float = 15.0) -> None:
    url = f"http://127.0.0.1:{port}/api/health"
    request = urllib.request.Request(url, headers={"X-GTD-Token": token})
    deadline = time.time() + timeout
    last_error: Exception | None = None
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(request, timeout=1) as response:
                if response.status == 200:
                    return
        except Exception as exc:  # server may still be starting
            last_error = exc
            time.sleep(0.15)
    raise RuntimeError(f"API did not start: {last_error}")


def _already_running_window() -> None:
    try:
        import webview

        webview.create_window(
            APP_TITLE,
            html="<div style='font-family:-apple-system;padding:24px'><h3>GTD 工作台已在运行</h3><p>请切换到已打开的窗口。</p></div>",
            width=420,
            height=180,
        )
        webview.start()
    except Exception:
        print("GTD 工作台已在运行")


def _write_crash_log(data_dir: Path) -> None:
    try:
        (data_dir / "error.log").write_text(traceback.format_exc(), encoding="utf-8")
    except Exception:
        pass


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="GTD 工作台桌面启动器")
    parser.add_argument("--smoke-test", action="store_true", help="启动 API 并自检后退出")
    parser.add_argument("--no-window", action="store_true", help="只启动本地 API，不打开窗口")
    parser.add_argument("--port", type=int, default=0, help="固定端口（默认随机）")
    args = parser.parse_args(argv)

    data_dir = app_data_dir()
    lock = _acquire_lock(data_dir / "app.lock")
    if lock is None:
        _already_running_window()
        return 0

    token = secrets.token_urlsafe(24)
    try:
        app = create_app(token=token, data_dir=data_dir)
    except Exception:
        _write_crash_log(data_dir)
        raise

    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    sock.bind(("127.0.0.1", args.port))
    sock.listen(128)
    port = sock.getsockname()[1]

    config = uvicorn.Config(
        app,
        log_level=os.environ.get("GTD_LOG_LEVEL", "warning"),
        access_log=False,
        lifespan="on",
    )
    server = uvicorn.Server(config)
    thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
    thread.start()

    try:
        _wait_health(port, token)
    except Exception:
        _write_crash_log(data_dir)
        server.should_exit = True
        thread.join(timeout=3)
        raise

    if args.smoke_test:
        # Verify API + bundled web assets + state endpoint.
        for path in ("/", "/api/state"):
            request = urllib.request.Request(
                f"http://127.0.0.1:{port}{path}", headers={"X-GTD-Token": token}
            )
            with urllib.request.urlopen(request, timeout=3) as response:
                if response.status != 200:
                    raise RuntimeError(f"smoke test failed for {path}")
                body = response.read()
                if path == "/" and b"GTD" not in body:
                    raise RuntimeError("web assets are missing from the bundle")
        print(f"READY http://127.0.0.1:{port}/")
        server.should_exit = True
        thread.join(timeout=5)
        return 0

    if args.no_window:
        print(f"READY http://127.0.0.1:{port}/")
        server.should_exit = True
        thread.join(timeout=5)
        return 0

    query = urllib.parse.urlencode({"token": token})
    url = f"http://127.0.0.1:{port}/?{query}"
    try:
        import webview

        webview.create_window(
            APP_TITLE,
            url=url,
            width=1320,
            height=860,
            min_size=(1024, 700),
        )
        webview.start(debug=bool(os.environ.get("GTD_DEBUG")))
    except Exception:
        _write_crash_log(data_dir)
        raise
    finally:
        server.should_exit = True
        thread.join(timeout=5)
    return 0


if __name__ == "__main__":
    sys.exit(main())
