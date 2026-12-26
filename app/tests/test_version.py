from __future__ import annotations

import subprocess
import sys
import tomllib
from pathlib import Path

from fastapi.testclient import TestClient

from gtd_app import __version__

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "app" / "scripts" / "version.py"


def run_version_script(*args: str, root: Path | None = None) -> subprocess.CompletedProcess[str]:
    command = [sys.executable, str(SCRIPT)]
    if root is not None:
        command.extend(["--root", str(root)])
    command.extend(args)
    return subprocess.run(
        command, capture_output=True, text=True, encoding="utf-8", timeout=60
    )


def test_version_has_single_source() -> None:
    from gtd_app._version import __version__ as source_version

    assert __version__ == source_version
    assert __version__.count(".") == 2


def test_pyproject_reads_dynamic_version() -> None:
    project = tomllib.loads((ROOT / "app" / "pyproject.toml").read_text(encoding="utf-8"))
    assert "version" not in project["project"]
    assert "version" in project["project"]["dynamic"]
    attr = project["tool"]["setuptools"]["dynamic"]["version"]["attr"]
    assert attr == "gtd_app._version.__version__"


def test_changelog_has_current_version() -> None:
    changelog = (ROOT / "CHANGELOG.md").read_text(encoding="utf-8")
    assert f"## [{__version__}]" in changelog


def test_health_reports_version(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"ok": True, "version": __version__}


def test_ui_reads_version_from_backend() -> None:
    index = (ROOT / "app" / "web" / "index.html").read_text(encoding="utf-8")
    app_js = (ROOT / "app" / "web" / "assets" / "app.js").read_text(encoding="utf-8")
    assert 'id="app-version"' in index
    assert "本地版 v0." not in index
    assert "applyAppVersion(await window.GTD_API.health())" in app_js
    assert "本地版 v0." not in app_js


def test_version_script_show_and_check() -> None:
    shown = run_version_script("show")
    assert shown.returncode == 0, shown.stderr
    assert shown.stdout.strip() == __version__

    checked = run_version_script("check")
    assert checked.returncode == 0, checked.stderr

    tagged = run_version_script("check", "--tag", f"v{__version__}-win-preview")
    assert tagged.returncode == 0, tagged.stderr

    mismatched = run_version_script("check", "--tag", "v9.9.9")
    assert mismatched.returncode == 1
    assert "不一致" in mismatched.stderr


def test_version_script_bumps_isolated_copy(tmp_path: Path) -> None:
    app_dir = tmp_path / "app"
    package_dir = app_dir / "src" / "gtd_app"
    package_dir.mkdir(parents=True)
    (package_dir / "_version.py").write_text('__version__ = "1.2.3"\n', encoding="utf-8")
    (package_dir / "__init__.py").write_text(
        "from ._version import __version__\n", encoding="utf-8"
    )
    (app_dir / "pyproject.toml").write_text(
        "[project]\n"
        'name = "gtd-workbench"\n'
        'dynamic = ["version"]\n'
        "[tool.setuptools.dynamic]\n"
        'version = { attr = "gtd_app._version.__version__" }\n',
        encoding="utf-8",
    )
    (tmp_path / "CHANGELOG.md").write_text(
        "# 更新日志\n\n## [1.2.3] - 2026-01-01\n\n### 新增\n\n- 初始\n",
        encoding="utf-8",
    )

    bumped = run_version_script("bump", "minor", root=tmp_path)
    assert bumped.returncode == 0, bumped.stderr
    assert '__version__ = "1.3.0"' in (package_dir / "_version.py").read_text(encoding="utf-8")
    changelog = (tmp_path / "CHANGELOG.md").read_text(encoding="utf-8")
    assert "## [1.3.0]" in changelog
    assert changelog.index("## [1.3.0]") < changelog.index("## [1.2.3]")

    # The bump writes a placeholder; check refuses an empty version section.
    unfilled = run_version_script("check", root=tmp_path)
    assert unfilled.returncode == 1
    assert "还没有填写变更内容" in unfilled.stderr

    changelog = changelog.replace("### 变更\n\n-", "### 变更\n\n- 测试版本")
    (tmp_path / "CHANGELOG.md").write_text(changelog, encoding="utf-8")
    checked = run_version_script("check", root=tmp_path)
    assert checked.returncode == 0, checked.stderr
    assert run_version_script("check", "--tag", "v1.3.0", root=tmp_path).returncode == 0

    dry = run_version_script("bump", "patch", "--dry-run", root=tmp_path)
    assert dry.returncode == 0
    assert "1.3.0 -> 1.3.1" in dry.stdout
    assert "1.3.0" in (package_dir / "_version.py").read_text(encoding="utf-8")


def test_version_script_build_artifacts(tmp_path: Path) -> None:
    win_file = tmp_path / "windows-version-info.txt"
    result = run_version_script("win-version-file", "--output", str(win_file))
    assert result.returncode == 0, result.stderr
    text = win_file.read_text(encoding="utf-8")
    major, minor, patch = (int(part) for part in __version__.split("."))
    assert f"filevers=({major}, {minor}, {patch}, 0)" in text
    assert f"StringStruct('FileVersion', '{__version__}')" in text

    info_file = tmp_path / "VERSION.txt"
    result = run_version_script("build-info", "--output", str(info_file))
    assert result.returncode == 0, result.stderr
    info = info_file.read_text(encoding="utf-8")
    assert f"version: {__version__}" in info
    assert "commit:" in info
    assert "built:" in info
