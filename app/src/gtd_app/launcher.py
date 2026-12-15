from __future__ import annotations

import argparse
import os
import secrets
import socket
import sys
import threading
import time
import traceback
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path

import uvicorn

from .api import create_app
from .config import app_data_dir

APP_TITLE = "GTD 工作台"
_LOCK_HANDLE = None


# ---------------------------------------------------------------------------
# single instance
# ---------------------------------------------------------------------------
def _acquire_lock(path: Path):
    """Cross-platform single-instance lock.

    POSIX uses flock; Windows uses msvcrt byte-range locking.
    Returns the open handle on success, None if another instance owns the lock.
    """
    global _LOCK_HANDLE
    path.parent.mkdir(parents=True, exist_ok=True)
    handle = open(path, "a+")
    try:
        if sys.platform == "win32":
            import msvcrt

            handle.seek(0, os.SEEK_END)
            if handle.tell() == 0:
                handle.write(" ")
                handle.flush()
            handle.seek(0)
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        else:
            import fcntl

            fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
    except Exception:
        handle.close()
        return None
    _LOCK_HANDLE = handle
    return handle


# ---------------------------------------------------------------------------
# health / messages / webview2
# ---------------------------------------------------------------------------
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


def _show_message(title: str, text: str) -> None:
    if sys.platform == "win32":
        try:
            import ctypes

            ctypes.windll.user32.MessageBoxW(0, text, title, 0x40)
            return
        except Exception:
            pass
    try:
        import tkinter as tk
        from tkinter import messagebox

        root = tk.Tk()
        root.withdraw()
        messagebox.showinfo(title, text)
        root.destroy()
    except Exception:
        print(f"{title}: {text}")


def _already_running_window() -> None:
    _show_message(APP_TITLE, "GTD 工作台已在运行，请切换到已打开的窗口。")


def _has_webview2() -> bool:
    """Check the Edge WebView2 runtime on Windows.

    pywebview uses WebView2 for its native Windows window. Windows 10/11 usually
    has the Evergreen runtime installed. If it is missing we fall back to a
    browser tab so the app still works without administrator privileges.
    """
    if sys.platform != "win32":
        return True
    candidates: list[Path] = []
    env_folder = os.environ.get("WEBVIEW2_BROWSER_EXECUTABLE_FOLDER")
    if env_folder:
        candidates.append(Path(env_folder) / "msedgewebview2.exe")
    for env_name in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
        root = os.environ.get(env_name)
        if not root:
            continue
        base = Path(root) / "Microsoft" / "EdgeWebView" / "Application"
        candidates.extend(base.glob("*/msedgewebview2.exe"))
    return any(p.exists() for p in candidates)


def _write_crash_log(data_dir: Path) -> None:
    try:
        (data_dir / "error.log").write_text(traceback.format_exc(), encoding="utf-8")
    except Exception:
        pass


def _browser_mode(port: int, token: str, data_dir: Path) -> None:
    """Fallback: run the local server and keep it alive with a small Tk window."""
    query = urllib.parse.urlencode({"token": token})
    url = f"http://127.0.0.1:{port}/?{query}"
    webbrowser.open(url)
    try:
        import tkinter as tk
        from tkinter import ttk

        root = tk.Tk()
        root.title(f"{APP_TITLE} · 浏览器模式")
        root.geometry("560x210")
        root.resizable(False, False)
        frame = ttk.Frame(root, padding=18)
        frame.pack(fill="both", expand=True)
        ttk.Label(
            frame,
            text="GTD 工作台已在默认浏览器中打开",
            font=("Microsoft YaHei", 12, "bold") if sys.platform == "win32" else ("PingFang SC", 12, "bold"),
        ).pack(anchor="w")
        ttk.Label(
            frame,
            text="WebView2 不可用，已自动降级为浏览器模式。\n关闭此窗口会停止本地服务。",
            justify="left",
        ).pack(anchor="w", pady=(8, 4))
        ttk.Label(frame, text=url, foreground="#687385").pack(anchor="w", pady=(0, 14))
        buttons = ttk.Frame(frame)
        buttons.pack(anchor="w")
        ttk.Button(buttons, text="打开浏览器", command=lambda: webbrowser.open(url)).pack(side="left")
        ttk.Button(buttons, text="退出", command=root.destroy).pack(side="left", padx=(8, 0))
        root.protocol("WM_DELETE_WINDOW", root.destroy)
        root.mainloop()
    except Exception:
        _show_message(APP_TITLE, "已在默认浏览器中打开 GTD 工作台。关闭此对话框会停止本地服务。")
    finally:
        print(f"STOPPED http://127.0.0.1:{port}/")


# ---------------------------------------------------------------------------
# main
# ---------------------------------------------------------------------------
def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="GTD 工作台桌面启动器")
    parser.add_argument("--smoke-test", action="store_true", help="启动 API 并自检后退出")
    parser.add_argument("--no-window", action="store_true", help="只启动本地 API，不打开窗口")
    parser.add_argument("--browser", action="store_true", help="强制使用浏览器模式")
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

    force_browser = args.browser or os.environ.get("GTD_FORCE_BROWSER") == "1"
    if sys.platform == "win32" and not force_browser and not _has_webview2():
        force_browser = True

    if force_browser:
        try:
            _browser_mode(port, token, data_dir)
        finally:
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
        # WebView2 / pywebview can fail at runtime even after detection; keep
        # the app usable through the browser fallback.
        try:
            _browser_mode(port, token, data_dir)
        except Exception:
            raise
    finally:
        server.should_exit = True
        thread.join(timeout=5)
    return 0


if __name__ == "__main__":
    sys.exit(main())
