# Windows 版构建与使用

> 状态：Windows 适配代码与 GitHub Actions 构建流水线已就绪；需要在 Windows 环境实际构建、验收。
> 最后更新：2026-12-15

## 1. 选型

**同一套 Python 后端 + 现有 Web UI + pywebview（Edge WebView2）+ PyInstaller portable zip。**

```
现有 HTML/CSS/JS UI
        ↓
FastAPI + SQLite（与 macOS 完全一致）
        ↓
Windows: pywebview (Edge WebView2)
        ↓
PyInstaller --onedir → 便携目录 → zip
```

不选 Electron / Tauri / Flutter 的原因：现有 UI 和 Python 后端已经稳定，换壳需要重做桌面窗口、后端进程打包或整体 UI，功能一致性成本高；pywebview 直接复用当前代码。

## 2. 交付形态

`GTD-Workbench-win-x64-portable.zip`，解压后：

```
GTD Workbench/
├── GTD Workbench.exe
├── _internal/                  # Python、FastAPI、UI、pywebview 等
├── data/
│   └── README.txt              # 便携数据目录
└── README-Windows.txt
```

- 解压到任意可写位置（桌面、D 盘、用户目录）→ 双击 exe。
- 不使用 MSI/NSIS 安装器，不写注册表，不装服务，不需要管理员权限。
- 数据默认在 `data/gtd.sqlite`；如果目录不可写，回退到 `%LOCALAPPDATA%\GTD Workbench`。
- 未签名 exe 首次运行可能触发 SmartScreen「更多信息 → 仍要运行」，不需要 admin。

## 3. WebView2

- Windows 10/11 通常已带 Edge WebView2。
- 启动器会检测 WebView2；缺失时自动进入**浏览器模式**：启动本地 FastAPI，用默认浏览器打开同一套 UI，功能一致，只是没有独立窗口。
- 浏览器模式会弹一个 TK 小窗口「打开浏览器 / 退出」；关闭它即停止本地服务。
- 也可以用 `--browser` 参数强制浏览器模式，用 `--no-window` 只启动 API。
- 不需要管理员安装任何组件；如果以后要求完全离线原生窗口，可以另出内置固定版 WebView2 运行时的加大版 zip。

## 4. 数据与迁移

| 场景 | 位置 |
| --- | --- |
| 便携模式（默认） | `<解压目录>/data/gtd.sqlite` |
| 目录不可写时 | `%LOCALAPPDATA%\GTD Workbench\gtd.sqlite` |
| macOS | `~/Library/Application Support/GTD Workbench/gtd.sqlite` |

macOS → Windows：mac 版「数据管理」导出 JSON，Windows 版导入。
Windows → macOS：反向操作。
SQLite schema 完全一致。

## 5. 构建方式

### 5.1 GitHub Actions（推荐）

仓库自带 `.github/workflows/build-windows.yml`：

- 触发：手动 `workflow_dispatch`，或推送 `v*` tag。
- 环境：`windows-latest` + Python 3.12。
- 步骤：pytest → `app/scripts/build_windows.ps1` → 上传 artifact `GTD-Workbench-Windows-portable`。
- 产物：`app/dist/GTD-Workbench-win-x64-portable.zip`。

```bash
# 推送后
git tag v0.1.0-windows
git push origin v0.1.0-windows
# 或在 GitHub Actions 页面手动 Run workflow
```

### 5.2 本地 Windows 构建

需要 Windows 10/11 + Python 3.12 + PowerShell：

```powershell
cd app
powershell -ExecutionPolicy Bypass -File .\scripts\build_windows.ps1
```

脚本会创建 `.venv`、安装依赖、跑 pytest、PyInstaller 打包、`--smoke-test` 自检、创建 `data/` 目录、压缩 zip。

PyInstaller 不能从 macOS 交叉编译 Windows 包。

### 5.3 打包细节

- `--onedir`（不是 onefile）：启动更快、WebView2/pythonnet 依赖更稳定、杀软误报更少。
- 图标：`assets/app.ico`。
- 包含：`web/`、`assets/`（含演示数据）、Python 运行时、FastAPI、uvicorn、pywebview、pythonnet/clr。
- 自检：打包后运行 `GTD Workbench.exe --smoke-test`，验证 API、静态 UI、状态接口。
- 构建脚本会为便携数据目录放 `data/README.txt`，确保 zip 解压后存在可写 `data/`。

## 6. 功能一致性清单

与 macOS 版共用代码，以下功能应保持一致：

- 收集箱、项目/行动项、今日计划、三种来源、责任、耗时
- 任务/项目双击改名、悬停提示、拖拽（今日/项目/四象限）
- DDL 提醒、一键加入今日、DDL 排序/筛选、全局 DDL 一览
- 普通任务重复规则、周期任务工作池（模板 + 提前生成条数）
- 日终复盘、历史回看、四象限、备份导出/导入
- 本地 SQLite 自动保存、单实例

需要 Windows 实测确认的差异点：

- 原生窗口（WebView2）与浏览器降级模式
- 中文/DPI 125% / 150% 显示
- 备份导出下载、导入文件选择在 WebView2 中的行为
- SmartScreen 提示与无 admin 启动
- 便携 `data/` 目录写入与迁移

## 7. 验收清单（Windows 干净环境）

- [ ] 无 Python、无管理员账号，解压后双击可运行
- [ ] 不触发 UAC / 不需要安装
- [ ] 有 WebView2 时打开原生窗口；移除/无运行时降级浏览器可用
- [ ] 所有 macOS 功能可操作（按第 6 节）
- [ ] 数据写入 `data/gtd.sqlite`，重启不丢
- [ ] 备份导出/导入可用；mac ↔ Windows 数据可迁移
- [ ] DPI 125%/150% 不模糊、不溢出
- [ ] 单实例：重复双击不会启动第二个服务
- [ ] 日志/异常写入 `data/error.log`

## 8. 已知风险

- **WebView2 运行时**：极少数精简系统缺失，已用浏览器模式兜底；原生窗口依赖它。
- **SmartScreen / 杀软**：未签名 PyInstaller exe 可能被提示或误报；后续可代码签名。
- **备份下载**：WebView2 的下载行为需要实测；若不可用，改为 pywebview 原生文件对话框。
- **CI 首次构建**：pywebview/pythonnet 的 PyInstaller 隐藏依赖需要在 Windows 首次构建时根据日志修正。
- **无 Windows 构建环境时**：只能准备代码和 CI，无法在 macOS 上产出 exe。
