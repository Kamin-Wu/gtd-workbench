from __future__ import annotations

from pathlib import Path

from gtd_app import launcher


def test_smoke_test_writes_diagnostics(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("GTD_DATA_DIR", str(tmp_path))
    assert launcher.main(["--smoke-test"]) == 0
    smoke = (tmp_path / "smoke-test.log").read_text(encoding="utf-8")
    assert smoke.startswith("OK")
    runtime = (tmp_path / "runtime.log").read_text(encoding="utf-8")
    assert "health ok" in runtime
    assert "smoke: /api/state ok" in runtime
    assert "READY http://127.0.0.1:" in runtime


def test_smoke_failure_is_logged(tmp_path: Path, monkeypatch) -> None:
    monkeypatch.setenv("GTD_DATA_DIR", str(tmp_path))

    def boom(**kwargs):
        raise RuntimeError("boom-create-app")

    monkeypatch.setattr(launcher, "create_app", boom)
    assert launcher.main(["--smoke-test"]) == 1
    assert "boom-create-app" in (tmp_path / "error.log").read_text(encoding="utf-8")
    assert "FATAL" in (tmp_path / "runtime.log").read_text(encoding="utf-8")
    assert (tmp_path / "smoke-test.log").read_text(encoding="utf-8").startswith("FAIL")


def test_native_window_downloads_enabled() -> None:
    class FakeWebView:
        settings = {"ALLOW_DOWNLOADS": False}

    launcher._enable_webview_downloads(FakeWebView)
    assert FakeWebView.settings["ALLOW_DOWNLOADS"] is True


def test_single_instance_lock_blocks_second_process(tmp_path: Path) -> None:
    import subprocess
    import sys

    lock_path = tmp_path / "app.lock"
    first = launcher._acquire_lock(lock_path)
    try:
        assert first is not None
        script = (
            "from pathlib import Path; "
            "from gtd_app.launcher import _acquire_lock; "
            f"print('yes' if _acquire_lock(Path({str(lock_path)!r})) else 'no')"
        )
        result = subprocess.run(
            [sys.executable, "-c", script],
            capture_output=True,
            text=True,
            timeout=60,
        )
        assert result.returncode == 0, result.stderr
        assert result.stdout.strip() == "no", result.stdout
    finally:
        if first is not None:
            first.close()
