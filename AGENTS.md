# 仓库约定

## 版本号管理（每次迭代必须执行）

本项目要求**每次迭代都做版本号管理**，不能提交“改了代码 / 文档但版本号和 CHANGELOG 没变”的迭代。细则见 `docs/06-版本号管理.md`。

- 版本号唯一来源：`app/src/gtd_app/_version.py` 的 `__version__`（`MAJOR.MINOR.PATCH`）。
- 不要在 `pyproject.toml`、前端、构建脚本、文档或发布标签里另写一份版本号；`pyproject.toml` 使用动态版本，前端从 `/api/health` 读取。
- 每次迭代开始或收尾时，在 `app` 目录运行：
  ```bash
  .venv/bin/python scripts/version.py bump patch   # 修复 / 小改；新功能用 minor；不兼容变更用 major
  ```
- 然后必须在仓库根目录 `CHANGELOG.md` 的新版本条目下写实际变更（不能只留 `-` 占位）。
- 提交前运行 `.venv/bin/python scripts/version.py check`，确认版本号、`pyproject.toml`、`CHANGELOG.md` 一致。
- 发布标签必须匹配当前版本号：`vX.Y.Z` 或 `vX.Y.Z-<后缀>`（如 `v0.2.0-win-preview`）；标签不匹配时 CI 会失败。
- Windows / macOS 构建脚本会自动读取版本号并写入 exe / app 版本信息与 `VERSION.txt`，不要手工修改构建产物中的版本。

## 测试

```bash
cd app
PYTHONPATH=src .venv/bin/python -m pytest -q
```

版本号相关测试在 `app/tests/test_version.py`。
