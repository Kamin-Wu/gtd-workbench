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
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path

import uvicorn

from . import __version__
from .api import create_app
from .config import app_data_dir

APP_TITLE = "GTD 工作台"
APP_TITLE_VERSION = f"{APP_TITLE} v{__version__}"
_LOCK_HANDLE = None
_DIAG_STREAM = None


# ---------------------------------------------------------------------------
# diagnostics
# ---------------------------------------------------------------------------
def _runtime_log(data_dir: Path, message: str) -> None:
    """Append a startup/runtime milestone to runtime.log (best effort)."""
    try:
        path = data_dir / "runtime.log"
        stamp = time.strftime("%Y-%m-%d %H:%M:%S")
        with open(path, "a", encoding="utf-8") as handle:
            handle.write(f"[{stamp}] {message}\n")
    except Exception:
        pass


def _smoke_result(data_dir: Path, text: str) -> None:
    """Write the result of --smoke-test where the build script can read it."""
    try:
        (data_dir / "smoke-test.log").write_text(text + "\n", encoding="utf-8")
    except Exception:
        pass


def _setup_runtime_logging(data_dir: Path) -> None:
    """Redirect stdout/stderr to runtime.log when running windowed.

    PyInstaller --windowed apps have no console, so sys.stdout/sys.stderr are
    None on Windows. Redirecting them makes startup tracebacks and library
    logs visible in runtime.log instead of disappearing or popping a dialog.
    """
    global _DIAG_STREAM
    try:
        log_path = data_dir / "runtime.log"
        if log_path.exists() and log_path.stat().st_size > 512 * 1024:
            backup = data_dir / "runtime.log.1"
            try:
                backup.unlink()
            except OSError:
                pass
            try:
                log_path.replace(backup)
            except OSError:
                pass
        stream = open(log_path, "a", encoding="utf-8", buffering=1)
        _DIAG_STREAM = stream
        if sys.stdout is None:
            sys.stdout = stream
        if sys.stderr is None:
            sys.stderr = stream
    except Exception:
        pass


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


def _enable_webview_downloads(webview_module) -> None:
    """Allow the anchor-download used by 数据管理 → 导出备份.

    pywebview disables downloads by default. On Windows (WebView2) enabling this
    opens a native save dialog whose initial directory is the system Downloads
    folder; on macOS it opens NSSavePanel with the same default directory.
    """
    try:
        webview_module.settings["ALLOW_DOWNLOADS"] = True
    except Exception:
        # Keep the app usable if a future pywebview changes this settings API.
        pass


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
        root.title(f"{APP_TITLE_VERSION} · 浏览器模式")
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
def _run(args: argparse.Namespace, data_dir: Path) -> int:
    interactive = not (args.smoke_test or args.no_window)
    _runtime_log(
        data_dir,
        f"start argv={sys.argv[1:]} version={__version__} platform={sys.platform} "
        f"frozen={getattr(sys, 'frozen', False)} exe={sys.executable}",
    )

    # The smoke test and --no-window must never block on a message box: CI has
    # no one to dismiss it. Only real interactive launches own the lock.
    if not args.smoke_test:
        lock = _acquire_lock(data_dir / "app.lock")
        if lock is None:
            _runtime_log(data_dir, "lock not acquired (another instance is running)")
            if interactive:
                _already_running_window()
            return 0

    token = secrets.token_urlsafe(24)
    _runtime_log(data_dir, "creating app")
    app = create_app(token=token, data_dir=data_dir)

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
    _runtime_log(data_dir, f"server thread started on port {port}")

    try:
        _wait_health(port, token)
    except Exception:
        _write_crash_log(data_dir)
        _runtime_log(data_dir, "health check failed")
        server.should_exit = True
        thread.join(timeout=3)
        raise
    _runtime_log(data_dir, "health ok")

    if args.smoke_test:
        # Verify API + bundled web assets + state endpoint.
        _runtime_log(data_dir, "smoke: checking static UI and state endpoint")
        for path in ("/", "/api/health", "/api/state"):
            request = urllib.request.Request(
                f"http://127.0.0.1:{port}{path}", headers={"X-GTD-Token": token}
            )
            with urllib.request.urlopen(request, timeout=5) as response:
                if response.status != 200:
                    raise RuntimeError(f"smoke test failed for {path}")
                body = response.read()
                if path == "/" and b"GTD" not in body:
                    raise RuntimeError("web assets are missing from the bundle")
                if path == "/api/health":
                    payload = json.loads(body)
                    if payload.get("version") != __version__:
                        raise RuntimeError(
                            f"smoke test version mismatch: {payload.get('version')!r} != {__version__!r}"
                        )
            _runtime_log(data_dir, f"smoke: {path} ok")
        _smoke_result(data_dir, f"OK port={port} version={__version__}")
        _runtime_log(data_dir, f"READY http://127.0.0.1:{port}/")
        print(f"READY http://127.0.0.1:{port}/")
        server.should_exit = True
        thread.join(timeout=5)
        _runtime_log(data_dir, "smoke test finished")
        return 0

    if args.no_window:
        _runtime_log(data_dir, f"READY http://127.0.0.1:{port}/")
        print(f"READY http://127.0.0.1:{port}/")
        server.should_exit = True
        thread.join(timeout=5)
        return 0

    force_browser = args.browser or os.environ.get("GTD_FORCE_BROWSER") == "1"
    if sys.platform == "win32" and not force_browser and not _has_webview2():
        _runtime_log(data_dir, "WebView2 runtime not found; using browser mode")
        force_browser = True

    if force_browser:
        try:
            _browser_mode(port, token, data_dir)
        finally:
            _runtime_log(data_dir, "browser mode closed")
            server.should_exit = True
            thread.join(timeout=5)
        return 0

    query = urllib.parse.urlencode({"token": token})
    url = f"http://127.0.0.1:{port}/?{query}"
    try:
        import webview

        _enable_webview_downloads(webview)
        _runtime_log(data_dir, "opening native window")
        webview.create_window(
            APP_TITLE_VERSION,
            url=url,
            width=1320,
            height=860,
            min_size=(1024, 700),
        )
        webview.start(debug=bool(os.environ.get("GTD_DEBUG")))
    except Exception:
        _runtime_log(data_dir, "webview failed: " + traceback.format_exc().replace("\n", " | "))
        # WebView2 / pywebview can fail at runtime even after detection; keep
        # the app usable through the browser fallback.
        try:
            _browser_mode(port, token, data_dir)
        except Exception:
            raise
    finally:
        _runtime_log(data_dir, "window closed")
        server.should_exit = True
        thread.join(timeout=5)
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="GTD 工作台桌面启动器")
    parser.add_argument("--smoke-test", action="store_true", help="启动 API 并自检后退出")
    parser.add_argument("--no-window", action="store_true", help="只启动本地 API，不打开窗口")
    parser.add_argument("--browser", action="store_true", help="强制使用浏览器模式")
    parser.add_argument("--port", type=int, default=0, help="固定端口（默认随机）")
    args = parser.parse_args(argv)

    data_dir: Path | None = None
    try:
        data_dir = app_data_dir()
        _setup_runtime_logging(data_dir)
        if sys.platform == "win32":
            try:
                from .autostart import refresh_if_enabled

                if refresh_if_enabled():
                    _runtime_log(data_dir, "autostart entry refreshed to current executable")
            except Exception:
                _runtime_log(
                    data_dir,
                    "autostart refresh failed: " + traceback.format_exc().replace("\n", " | "),
                )
        return _run(args, data_dir)
    except SystemExit:
        raise
    except BaseException as exc:
        # Never let a startup failure turn into an invisible PyInstaller dialog
        # in a windowed build: log it and exit non-zero.
        if data_dir is not None:
            _write_crash_log(data_dir)
            _runtime_log(data_dir, "FATAL " + traceback.format_exc().replace("\n", " | "))
            if args.smoke_test:
                _smoke_result(data_dir, f"FAIL {type(exc).__name__}: {exc}")
            if not (args.smoke_test or args.no_window):
                try:
                    _show_message(APP_TITLE, "启动失败，详见数据目录下的 error.log 和 runtime.log。")
                except Exception:
                    pass
        try:
            traceback.print_exc()
        except Exception:
            pass
        return 1


if __name__ == "__main__":
    sys.exit(main())
