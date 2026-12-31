# GTD 工作台

本地优先的 GTD 桌面应用。把在 Excel 里维护的「工作池 + 当日工作计划」升级为「项目 → 行动项 + 收集箱 + 每日计划 + 复盘」。

**当前状态：macOS 本地版 MVP 可运行；Windows 便携版预览已构建并发布（[v0.1.0-win-preview](https://github.com/Kamin-Wu/gtd-workbench/releases/tag/v0.1.0-win-preview)，包内应用版本 0.6.0），待真实 Windows 桌面验收；Web 服务器模式已支持部署到服务器，供 Mac / Windows / Android 浏览器共同维护一份数据。**

**版本号：以 `app/src/gtd_app/_version.py` 为准，每次迭代都必须提升并更新 `CHANGELOG.md`（约定见 [版本号管理](docs/06-版本号管理.md)）。**

## 界面预览

| 今日工作台 | 工作收集箱 |
| --- | --- |
| ![今日工作台](docs/screenshots/local-today.png) | ![工作收集箱](docs/screenshots/local-inbox.png) |

| 周期性任务工作池 | 项目 · 工作池 |
| --- | --- |
| ![周期性任务](docs/screenshots/local-recurring.png) | ![项目工作池](docs/screenshots/local-projects.png) |

| 四象限 | 复盘 |
| --- | --- |
| ![四象限](docs/screenshots/local-matrix.png) | ![复盘](docs/screenshots/review.png) |

帮助与说明见 [帮助页截图](docs/screenshots/local-help.png)。

## 现在能做什么

- **工作收集箱**：随时收集（侧边栏常驻 / 右下角悬浮 / 快捷键 N），固定时间澄清为任务或项目，澄清为任务时可选择同时加入今日工作台；收集弹窗里也可直接选「加入今日」或「工作池」创建任务，并能按需展开「补充详细信息」填写状态、计划完成日期和进展（默认折叠、可选）；收集与新建任务默认「不重要 · 不紧急」、优先级「低」。
- **项目 · 工作池**：项目列表 + 行动项，项目进展、计划开始 / 截止、耗时自动汇总；行动项清单支持表头排序和按责任 / 四象限 / 优先级 / 状态筛选（筛选框支持多选），保留 DDL 排序 / 筛选；修改属性时保持当前顺序；简单任务放「独立任务」空项目。
- **删除与垃圾箱**：项目卡片 / 项目标题与任务行支持右键菜单删除，删除后进入「垃圾箱」；可恢复、永久删除或清空垃圾箱。删除项目会连同其行动项和当日计划记录一起归档，恢复时还原；「独立任务」「周期性任务」系统项目不可删除。
- **今日工作台**：晨间计划 / 执行模式，计划内 / 计划外 / 当天插入三种来源，记录状态与耗时，任务可移出今日工作台（未完成项回归工作池），回看历史日期时未完成任务可一键加入今日，日终复盘；任务列表默认按优先级排序，点击表头可按工作项 / 项目 / 责任 / 四象限 / 优先级 / 状态 / 当日耗时自定义排序；修改属性时保持当前顺序，不立即重排；表头下方支持按项目 / 责任 / 四象限 / 优先级 / 状态 / 当日耗时筛选，筛选框支持多选。
- **四象限与复盘**：按重要 / 紧急分布，近 7 天计划质量、项目耗时、阻塞 / 跟进 / 协助任务。
- **快速录入**：回车连续创建，属性沿用上一条；行内下拉微调。
- **任务截图**：任务详情「进展 & 下一步」支持直接粘贴图片（最多 9 张），可预览 / 移除，图片随本地数据保存与备份。
- **周期任务**：普通任务可设每天 / 工作日 / 每周 / 每月 + 可选截止日期，完成后自动生成下一次。
- **周期任务工作池**：与「独立任务」同级的特殊工作池，管理周期模板；模板每天自动生成带日期后缀的任务，可配置提前生成 1–31 条。
- **页面内查找**：`Ctrl / ⌘ + F` 打开类似浏览器的查找条，高亮当前页面全部匹配项，支持上一个 / 下一个、无结果提示与 `Esc` 关闭。
- **双击改名**：任务、项目名称双击就地编辑，Enter 保存、Esc 取消，不弹窗。
- **DDL 提醒**：今日页汇总逾期 / 今天 / 3 天内任务，每条可一键加入今日；任务行和普通项目卡片默认显示截止时间（未设为「未设截止」）；支持按 DDL 排序、全局 DDL 一览；项目页支持 DDL 排序与筛选。
- **拖拽与提示**：任务拖到「今日工作台」加入今天、拖到其他项目即移动、项目拖拽排序、四象限卡片拖拽改变重要/紧急；图标按钮中文悬停提示。
- **本地数据**：SQLite 自动保存，任务 / 项目详情侧边栏、收集项编辑和周期模板编辑修改后自动保存，无需手动点保存；JSON 备份导出 / 导入，数据管理里可清空或载入演示数据。
- **Windows 开机自启动**：Windows 版「数据管理」可开启 / 关闭开机自启动，只写入当前用户启动文件夹，不需要管理员权限，也不写注册表。
- **Web 多端访问**：同一套页面可部署到服务器，用访问口令登录；Mac / Windows / Android 浏览器共享同一个 SQLite 数据，页面空闲时自动拉取其他设备的更新。

## 版本号管理

版本号只有一个来源：`app/src/gtd_app/_version.py`。`pyproject.toml`、API `/api/health`、侧边栏与帮助页、窗口标题、Windows / macOS 打包产物和 CI 标签校验都读取或校验它；界面不再写死版本号。

```bash
cd app
.venv/bin/python scripts/version.py bump minor   # 每次迭代按 patch / minor / major 提升
.venv/bin/python scripts/version.py check        # 校验版本、CHANGELOG 与 pyproject
```

发布标签必须匹配版本号（`v0.2.0` 或 `v0.2.0-win-preview` 这样的格式）。完整流程、命令和判定规则见 [版本号管理](docs/06-版本号管理.md)。

## 运行开发版

```bash
cd app
python3.12 -m venv .venv
.venv/bin/pip install -e '.[dev]'
./scripts/dev.sh
# 打开 http://127.0.0.1:8765
```

开发数据默认在 `app/.data/gtd.sqlite`；首次启动是空白数据，可在「数据管理」里载入演示数据。

## Web 服务器 / 多设备访问

```bash
cd app
GTD_HOST=0.0.0.0 GTD_PORT=8765 \
GTD_TOKEN="换成长随机口令" GTD_DATA_DIR=/var/lib/gtd-workbench \
PYTHONPATH=src .venv/bin/python -m gtd_app.main
```

浏览器打开 `http://<服务器IP>:8765/`，输入 `GTD_TOKEN` 即可。也可以用仓库根目录的 `Dockerfile` / `docker-compose.yml` 部署。完整说明（认证、HTTPS 反向代理、数据备份、多设备同步、手机访问）见 [Web 端部署](docs/05-Web端部署.md)。

### 下载 Windows 便携版

- [GitHub Releases · v0.1.0-win-preview](https://github.com/Kamin-Wu/gtd-workbench/releases/tag/v0.1.0-win-preview)（实验性预览：原生窗口与真机交互尚待验收）
- 或到 Actions 的 `build-windows` run 里下载 `GTD-Workbench-Windows-portable` artifact（保留 90 天）

## 构建 Windows 便携版

需要 Windows 环境（PyInstaller 不能跨平台交叉编译）：

```powershell
cd app
powershell -ExecutionPolicy Bypass -File .\scripts\build_windows.ps1
```

或在 GitHub Actions 手动运行 `build-windows` workflow，下载 `GTD-Workbench-Windows-portable` artifact。

产物：`app/dist/GTD-Workbench-win-x64-portable.zip`；解压即用、无需 admin。WebView2 缺失时自动降级浏览器模式。

构建失败时会自动上传 `GTD-Workbench-Windows-diagnostics`（`runtime.log` / `error.log` / `smoke-test.log`）。详见 [Windows 版构建与使用](docs/04-Windows版构建与使用.md)。

## 构建 macOS 应用

```bash
cd app
./scripts/build_macos.sh
open "dist/GTD Workbench.app"
```

产物 `app/dist/GTD Workbench.app`，约 40MB，本地 ad-hoc 签名，自用可直接运行。对外分发需要 Apple Developer 公证。

## 技术架构

```
pywebview 原生窗口 (WKWebView)
        ↓ 127.0.0.1:随机端口 + 启动 token
FastAPI + uvicorn（本地 Python 服务）
        ↓
SQLite（WAL）
        ↑
现有 HTML/CSS/JS UI（从 demo/ 迁移，调用本地 API）
```

- 后端：FastAPI + Pydantic + SQLite，全量快照读写与校验。
- 桌面壳：pywebview；打包：PyInstaller。
- Web 服务器：同一 FastAPI + UI 直接以 `python -m gtd_app.main` 运行，口令登录 + 多端轮询刷新，见 [Web 端部署](docs/05-Web端部署.md)。
- 测试：pytest 后端 + headless Chrome 前端流程自检。

详细设计见 [docs/03-技术选型与架构.md](docs/03-技术选型与架构.md)。

## 目录结构

```
gtd/
├── app/                    # 正式应用（FastAPI + SQLite + 现有 UI + pywebview）
│   ├── src/gtd_app/        # 后端、启动器、数据层
│   ├── web/                # 从 demo 迁移的 UI
│   ├── tests/
│   └── scripts/            # dev.sh / build_macos.sh
├── demo/                   # 原交互原型，保留为设计基线
├── docs/                   # 边界、验收、技术架构、版本号管理
├── CHANGELOG.md            # 每个版本的变更记录
└── README.md
```

## 数据与备份

- macOS 数据：`~/Library/Application Support/GTD Workbench/gtd.sqlite`
- 左下角「数据管理」：导出 JSON、导入备份、清空数据、载入演示数据。
- 导出备份文件名形如 `gtd-backup-YYYY-MM-DD.json`，默认保存到系统「下载」目录；原生窗口会弹出保存对话框，可在其中改位置。
- 首版不做 Excel / CSV 文件导入。

## 路线图

| 阶段 | 内容 | 状态 |
| --- | --- | --- |
| macOS MVP | 核心闭环 + 本地存储 + 打包 | **已完成，待自用验收** |
| Windows 便携版 | 同栈 pywebview + PyInstaller，免 admin | **预览包已发布，待真机验收** |
| 自用打磨 | 按验收清单修问题、Intel 构建、自动备份 | 下一步 |
| Web 服务器 | 同一服务 + 浏览器多端访问 | **已支持，轮询同步** |
| Android | 浏览器访问已可用；独立客户端 / PWA | 待定 |
| Excel 迁移 | 历史项目、行动项、计划导入 | 后续评估 |

## 设计基线

`demo/` 保留为 v0.3 交互原型，用于对照视觉与交互；功能边界见 [docs/01-一期功能边界.md](docs/01-一期功能边界.md)，验收清单见 [docs/02-Demo验收清单与待确认问题.md](docs/02-Demo验收清单与待确认问题.md)。
