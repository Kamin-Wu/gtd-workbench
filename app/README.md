# GTD 工作台 · 本地 / Web 版

FastAPI + SQLite + 现有 Web UI + pywebview 的本地 GTD 桌面应用；同一套后端也可部署为 Web 服务。

## 版本号

应用版本只定义在 `src/gtd_app/_version.py`，每次迭代都要提升版本号并更新仓库根目录 `CHANGELOG.md`：

```bash
cd app
.venv/bin/python scripts/version.py bump minor
.venv/bin/python scripts/version.py check
```

`pyproject.toml` 动态读取版本；API `/api/health`、界面、打包产物版本信息与 CI 标签校验均以该文件为准。详见仓库 `docs/06-版本号管理.md`。

## 开发运行

```bash
cd app
python3.12 -m venv .venv
.venv/bin/pip install -e '.[dev]'
./scripts/dev.sh
# 打开 http://127.0.0.1:8765
```

数据默认在 `app/.data/gtd.sqlite`（开发模式），也可以设置 `GTD_DATA_DIR`。

## Web 服务器（多设备访问）

```bash
cd app
PYTHONPATH=src GTD_HOST=0.0.0.0 GTD_PORT=8765 \
GTD_TOKEN='换成长随机口令' GTD_DATA_DIR=/var/lib/gtd-workbench \
.venv/bin/python -m gtd_app.main
```

浏览器打开 `http://<服务器IP>:8765/`，输入 `GTD_TOKEN` 即可。首次进入会显示访问口令登录页。
完整部署说明、Docker Compose、HTTPS 反向代理和手机访问见仓库 `docs/05-Web端部署.md`。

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
PYTHONPATH=src .venv/bin/python -m pytest -q
```

## Windows 便携版

Windows 构建需要 Windows 10/11 + Python 3.12（PyInstaller 不能从 macOS 交叉编译）：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build_windows.ps1
```

产物：`dist/GTD-Workbench-win-x64-portable.zip`，解压即用、无需管理员权限。
WebView2 缺失时启动器自动降级为浏览器模式。详见 `README-Windows.txt` 和仓库 `docs/04-Windows版构建与使用.md`。
