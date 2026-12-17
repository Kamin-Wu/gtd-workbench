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
