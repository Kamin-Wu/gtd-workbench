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

## Windows 便携版

Windows 构建需要 Windows 10/11 + Python 3.12（PyInstaller 不能从 macOS 交叉编译）：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build_windows.ps1
```

产物：`dist/GTD-Workbench-win-x64-portable.zip`，解压即用、无需管理员权限。
WebView2 缺失时启动器自动降级为浏览器模式。详见 `README-Windows.txt` 和仓库 `docs/04-Windows版构建与使用.md`。
