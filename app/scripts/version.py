#!/usr/bin/env python3
"""Version management for GTD Workbench.

The app version has one source of truth: ``app/src/gtd_app/_version.py``.
This script keeps the related places in sync and validates them:

* ``pyproject.toml`` reads the version dynamically from ``gtd_app._version``
* ``gtd_app.__version__`` re-exports the same value (used by the API/UI)
* ``CHANGELOG.md`` must contain a section for the current version
* release tags must be ``v<version>`` or ``v<version>-<suffix>``
* Windows builds get a generated PyInstaller version resource
* build artifacts get a ``VERSION.txt`` with version/commit/build time

Typical use, from the ``app`` directory::

    python scripts/version.py show
    python scripts/version.py check
    python scripts/version.py bump minor
    # edit CHANGELOG.md with this iteration's changes, then commit and tag
    git tag "v$(python scripts/version.py show)"
"""

from __future__ import annotations

import argparse
import ast
import datetime as dt
import re
import subprocess
import sys
import tomllib
from pathlib import Path

DEFAULT_ROOT = Path(__file__).resolve().parents[2]
VERSION_RE = re.compile(r"^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$")
TAG_VERSION_RE = re.compile(r"^v(?P<version>\d+\.\d+\.\d+)(?P<suffix>-[0-9A-Za-z][0-9A-Za-z.-]*)?$")
PACKAGE_IMPORT_RE = re.compile(r"from\s+\._version\s+import\s+__version__")
CHANGELOG_SECTION_RE = re.compile(
    r"^## \[(?P<name>[^\]]+)\](?: - \d{4}-\d{2}-\d{2})?\s*$", re.MULTILINE
)


class VersionError(RuntimeError):
    """A version-management invariant was violated."""


def _paths(root: Path) -> dict[str, Path]:
    app_dir = root / "app"
    return {
        "root": root,
        "app": app_dir,
        "version": app_dir / "src" / "gtd_app" / "_version.py",
        "init": app_dir / "src" / "gtd_app" / "__init__.py",
        "pyproject": app_dir / "pyproject.toml",
        "changelog": root / "CHANGELOG.md",
    }


def _validate_version(version: str) -> str:
    version = version.strip()
    if not VERSION_RE.fullmatch(version):
        raise VersionError(
            f"版本号必须是 MAJOR.MINOR.PATCH（例如 0.2.0），当前为：{version!r}"
        )
    return version


def _version_parts(version: str) -> tuple[int, int, int]:
    version = _validate_version(version)
    return tuple(int(part) for part in version.split("."))  # type: ignore[return-value]


def read_version(root: Path) -> str:
    path = _paths(root)["version"]
    try:
        tree = ast.parse(path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise VersionError(f"找不到版本号文件：{path}") from exc
    for node in tree.body:
        if isinstance(node, ast.Assign):
            for target in node.targets:
                if isinstance(target, ast.Name) and target.id == "__version__":
                    try:
                        value = ast.literal_eval(node.value)
                    except (ValueError, TypeError) as exc:
                        raise VersionError(f"{path} 中的 __version__ 必须是字符串字面量") from exc
                    if not isinstance(value, str):
                        raise VersionError(f"{path} 中的 __version__ 必须是字符串")
                    return _validate_version(value)
    raise VersionError(f"{path} 中缺少 __version__ 定义")


def write_version(root: Path, version: str) -> None:
    path = _paths(root)["version"]
    version = _validate_version(version)
    text = path.read_text(encoding="utf-8")
    updated, count = re.subn(
        r'(?m)^(__version__\s*=\s*)(["\'])[^"\']*\2',
        lambda match: f'{match.group(1)}"{version}"',
        text,
        count=1,
    )
    if count != 1:
        raise VersionError(f"无法在 {path} 中定位 __version__ 赋值")
    path.write_text(updated, encoding="utf-8")


def compute_bump(current: str, part: str) -> str:
    major, minor, patch = _version_parts(current)
    if part == "major":
        return f"{major + 1}.0.0"
    if part == "minor":
        return f"{major}.{minor + 1}.0"
    if part == "patch":
        return f"{major}.{minor}.{patch + 1}"
    raise VersionError(f"未知的提升类型：{part}")


def _changelog_headings(text: str) -> set[str]:
    return {match.group("name") for match in CHANGELOG_SECTION_RE.finditer(text)}


def _changelog_section(text: str, version: str) -> str | None:
    pattern = re.compile(
        rf"(?ms)^## \[{re.escape(version)}\][^\n]*\n(?P<body>.*?)(?=^## \[|\Z)"
    )
    match = pattern.search(text)
    return match.group("body") if match else None


def update_changelog(root: Path, version: str, date: str | None = None) -> None:
    """Move [Unreleased] to ``version`` or insert a new section at the top."""
    path = _paths(root)["changelog"]
    date = date or dt.date.today().isoformat()
    text = path.read_text(encoding="utf-8") if path.exists() else "# 更新日志\n"
    if version in _changelog_headings(text):
        raise VersionError(f"CHANGELOG.md 已存在版本 {version} 的条目")
    new_section = f"## [{version}] - {date}"

    unreleased = re.search(
        r"(?m)^## \[Unreleased\](?: - \d{4}-\d{2}-\d{2})?[ \t]*$", text
    )
    if unreleased:
        updated = text[: unreleased.start()] + new_section + text[unreleased.end() :]
    else:
        first = re.search(r"(?m)^## \[", text)
        block = f"{new_section}\n\n### 变更\n\n-\n\n"
        if first:
            updated = text[: first.start()] + block + text[first.start() :]
        else:
            separator = "" if text.endswith("\n") else "\n"
            updated = f"{text}{separator}\n{block}"
    path.write_text(updated.rstrip() + "\n", encoding="utf-8")


def check_repo(root: Path, tag: str | None = None) -> str:
    """Validate all version invariants; returns the current version."""
    paths = _paths(root)
    version = read_version(root)

    try:
        pyproject = tomllib.loads(paths["pyproject"].read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise VersionError(f"找不到 {paths['pyproject']}") from exc
    project = pyproject.get("project", {})
    if "version" in project:
        raise VersionError(
            "pyproject.toml 不应再写死 version；请使用 dynamic = [\"version\"]"
        )
    if "version" not in project.get("dynamic", []):
        raise VersionError('pyproject.toml 的 project.dynamic 必须包含 "version"')
    attr = pyproject.get("tool", {}).get("setuptools", {}).get("dynamic", {}).get(
        "version", {}
    ).get("attr")
    if attr != "gtd_app._version.__version__":
        raise VersionError(
            "pyproject.toml 的 tool.setuptools.dynamic.version.attr 必须指向 "
            "gtd_app._version.__version__"
        )

    try:
        init_text = paths["init"].read_text(encoding="utf-8")
    except FileNotFoundError as exc:
        raise VersionError(f"找不到 {paths['init']}") from exc
    if not PACKAGE_IMPORT_RE.search(init_text):
        raise VersionError("gtd_app/__init__.py 必须从 ._version 导入 __version__")

    try:
        changelog = paths["changelog"].read_text(encoding="utf-8")
    except FileNotFoundError as exc:
        raise VersionError(f"找不到 {paths['changelog']}") from exc
    section = _changelog_section(changelog, version)
    if section is None:
        raise VersionError(
            f"CHANGELOG.md 缺少当前版本 {version} 的条目；每次迭代都要更新更新日志"
        )
    if not re.search(r"(?m)^- .*\S", section):
        raise VersionError(
            f"CHANGELOG.md 的版本 {version} 条目还没有填写变更内容；请用 “- 变更说明” 补充"
        )

    if tag is not None:
        match = TAG_VERSION_RE.fullmatch(tag.strip())
        if not match:
            raise VersionError(
                f"发布标签格式无效：{tag!r}；应类似 v{version} 或 v{version}-win-preview"
            )
        if match.group("version") != version:
            raise VersionError(
                f"发布标签 {tag} 与版本号 {version} 不一致；请先提升版本号或修改标签"
            )
    return version


def _git_commit(root: Path) -> str:
    try:
        result = subprocess.run(
            ["git", "-C", str(root), "rev-parse", "--short", "HEAD"],
            capture_output=True,
            text=True,
            timeout=10,
        )
    except (OSError, subprocess.SubprocessError):
        return "unknown"
    commit = result.stdout.strip() if result.returncode == 0 else ""
    if not commit:
        return "unknown"
    try:
        status = subprocess.run(
            ["git", "-C", str(root), "status", "--porcelain"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        if status.returncode == 0 and status.stdout.strip():
            commit += "-dirty"
    except (OSError, subprocess.SubprocessError):
        pass
    return commit


def build_info_text(root: Path, version: str) -> str:
    built = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return (
        f"GTD Workbench {version}\n"
        f"version: {version}\n"
        f"commit: {_git_commit(root)}\n"
        f"built: {built}\n"
    )


def windows_version_file(version: str) -> str:
    major, minor, patch = _version_parts(version)
    return f"""VSVersionInfo(
  ffi=FixedFileInfo(
    filevers=({major}, {minor}, {patch}, 0),
    prodvers=({major}, {minor}, {patch}, 0),
    mask=0x3f,
    flags=0x0,
    OS=0x40004,
    fileType=0x1,
    subtype=0x0,
    date=(0, 0)
  ),
  kids=[
    StringFileInfo([
      StringTable(
        '040904B0',
        [
          StringStruct('CompanyName', 'GTD Workbench'),
          StringStruct('FileDescription', 'GTD Workbench'),
          StringStruct('FileVersion', '{version}'),
          StringStruct('InternalName', 'GTD Workbench'),
          StringStruct('OriginalFilename', 'GTD Workbench.exe'),
          StringStruct('ProductName', 'GTD Workbench'),
          StringStruct('ProductVersion', '{version}')
        ]
      )
    ]),
    VarFileInfo([VarStruct('Translation', [1033, 1200])])
  ]
)
"""


def _write_output(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def _configure_stdio() -> None:
    """Keep Chinese messages printable on Windows CI/consoles with legacy code pages."""
    for name in ("stdout", "stderr"):
        stream = getattr(sys, name, None)
        if stream is None or not hasattr(stream, "reconfigure"):
            continue
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (OSError, ValueError):
            pass


def main(argv: list[str] | None = None) -> int:
    _configure_stdio()
    parser = argparse.ArgumentParser(description="GTD Workbench 版本号管理")
    parser.add_argument("--root", type=Path, default=DEFAULT_ROOT, help="仓库根目录")
    subparsers = parser.add_subparsers(dest="command", required=True)

    subparsers.add_parser("show", help="打印当前版本号")

    check_parser = subparsers.add_parser("check", help="校验版本号相关约束")
    check_parser.add_argument("--tag", help="校验发布标签（如 v0.2.0-win-preview）")

    bump_parser = subparsers.add_parser("bump", help="提升版本号并在 CHANGELOG 顶部新增条目")
    bump_parser.add_argument("part", choices=["major", "minor", "patch"])
    bump_parser.add_argument("--dry-run", action="store_true", help="只显示新版本号，不写文件")

    set_parser = subparsers.add_parser("set", help="直接设置版本号（需符合 MAJOR.MINOR.PATCH）")
    set_parser.add_argument("version")
    set_parser.add_argument("--dry-run", action="store_true", help="只显示结果，不写文件")

    win_parser = subparsers.add_parser("win-version-file", help="生成 PyInstaller Windows 版本资源")
    win_parser.add_argument("--output", type=Path, required=True)

    info_parser = subparsers.add_parser("build-info", help="生成构建产物里的 VERSION.txt")
    info_parser.add_argument("--output", type=Path, required=True)

    args = parser.parse_args(argv)
    root = args.root.expanduser().resolve()

    try:
        if args.command == "show":
            print(read_version(root))
            return 0

        if args.command == "check":
            version = check_repo(root, tag=args.tag)
            suffix = f"（标签 {args.tag}）" if args.tag else ""
            print(f"版本号检查通过：{version}{suffix}")
            return 0

        if args.command in {"bump", "set"}:
            current = read_version(root)
            new_version = (
                compute_bump(current, args.part)
                if args.command == "bump"
                else _validate_version(args.version)
            )
            if new_version == current:
                raise VersionError(f"版本号已经是 {current}")
            if args.dry_run:
                print(f"{current} -> {new_version}（dry-run，未写入）")
                return 0
            write_version(root, new_version)
            update_changelog(root, new_version)
            print(f"版本号已更新：{current} -> {new_version}")
            print("已写入：app/src/gtd_app/_version.py、CHANGELOG.md")
            print("请补充 CHANGELOG 条目，运行测试后提交并打标签（v<版本号>）。")
            return 0

        if args.command == "win-version-file":
            version = read_version(root)
            _write_output(args.output, windows_version_file(version))
            print(f"已生成 Windows 版本资源：{args.output}（{version}）")
            return 0

        if args.command == "build-info":
            version = read_version(root)
            _write_output(args.output, build_info_text(root, version))
            print(f"已生成构建信息：{args.output}（{version}）")
            return 0

    except VersionError as exc:
        print(f"版本号管理错误：{exc}", file=sys.stderr)
        return 1
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
