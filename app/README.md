# GTD 工作台 · 本地版

FastAPI + SQLite + 现有 Web UI + pywebview 的本地 GTD 桌面应用。

## 开发运行

```bash
cd app
python3.12 -m venv .venv
.venv/bin/pip install -e '.[dev]'
./scripts/dev.sh
# 打开 http://127.0.0.1:8765
```

数据默认在 `app/.data/gtd.sqlite`（开发模式），也可以设置 `GTD_DATA_DIR`。

## macOS 打包

```bash
cd app
./scripts/build_macos.sh
open "dist/GTD Workbench.app"
```

产物为 `dist/GTD Workbench.app`，本地 ad-hoc 签名，自用可直接运行；对外分发需要 Apple Developer 公证。

## 测试

```bash
cd app
.venv/bin/pytest
```
