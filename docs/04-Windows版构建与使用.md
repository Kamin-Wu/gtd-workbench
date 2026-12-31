# Windows 版构建与使用

> 状态：Windows 适配代码与 GitHub Actions 构建流水线已就绪；需要在 Windows 环境实际构建、验收。
> 最后更新：2026-12-31
> 当前应用版本以 `app/src/gtd_app/_version.py` 为准，不在文档里写死；版本约定见 [版本号管理](06-版本号管理.md)。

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

## 1.1 下载

- Release：[v0.1.0-win-preview](https://github.com/Kamin-Wu/gtd-workbench/releases/tag/v0.1.0-win-preview)（pre-release，24.9 MB；2026-12-31 更新 asset）
- 直链：<https://github.com/Kamin-Wu/gtd-workbench/releases/download/v0.1.0-win-preview/GTD-Workbench-win-x64-portable.zip>
- SHA256：`7561de062726bf32efc1544d17ad0efe7c0ab7b0affaba299c88a9e7a0d20a17`
- 当前 asset 由 commit `36ecc09` 构建（run [52932373771](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/52932373771)），应用版本 `0.6.0`；在上一版基础上增加快速收集「补充详细信息」、表头筛选与项目 DDL 筛选多选。上一版由 commit `9f622a2` 构建（run [51900189757](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/51900189757)）。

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
- 步骤：校验版本号 → `app/scripts/build_windows.ps1`（pytest → PyInstaller → 自检）→ 上传 artifact `GTD-Workbench-Windows-portable`。
- 产物：`app/dist/GTD-Workbench-win-x64-portable.zip`，压缩包内 `VERSION.txt` 记录版本号、commit 和构建时间。

```bash
# 先按版本号管理流程提升版本号并更新 CHANGELOG
VERSION="$(cd app && .venv/bin/python scripts/version.py show)"
git tag "v${VERSION}-windows"          # 必须匹配 app/src/gtd_app/_version.py
git push origin "v${VERSION}-windows"
# 或在 GitHub Actions 页面手动 Run workflow
```

标签名必须以 `v<当前版本号>` 开头（可有 `-windows` / `-win-preview` 等后缀）；否则 workflow 的 “Verify version” 步骤会失败。本地手动构建时，`build_windows.ps1` 也会先校验版本号和 CHANGELOG。

### 5.2 本地 Windows 构建

需要 Windows 10/11 + Python 3.12 + PowerShell：

```powershell
cd app
powershell -ExecutionPolicy Bypass -File .\scripts\build_windows.ps1
```

脚本会创建 `.venv`、安装依赖、校验版本号、跑 pytest、PyInstaller 打包、`--smoke-test` 自检、创建 `data/` 目录、写入 `VERSION.txt` 并压缩 zip。exe 的文件版本 / 产品版本来自 `app/src/gtd_app/_version.py`，无需手工填写。

PyInstaller 不能从 macOS 交叉编译 Windows 包。

### 5.3 打包细节

- `--onedir`（不是 onefile）：启动更快、WebView2/pythonnet 依赖更稳定、杀软误报更少。
- 图标：`assets/app.ico`。
- 版本：PyInstaller 使用 `version.py win-version-file` 生成的版本资源，exe 属性里能看到 `FileVersion` / `ProductVersion`；解压目录的 `VERSION.txt` 包含版本号、commit 与构建时间。
- 包含：`web/`、`assets/`（含演示数据）、Python 运行时、FastAPI、uvicorn、pywebview、pythonnet/clr。
- 自检：打包后运行 `GTD Workbench.exe --smoke-test`，验证 API、静态 UI、状态接口与 `/api/health` 返回的版本号。
- windowed exe 没有控制台，因此启动器把自检结果和启动过程写入数据目录：
  - `smoke-test.log`：`OK port=... version=...` 或 `FAIL ...`
  - `runtime.log`：启动过程里程碑（锁、建 app、端口、health、自检、退出）
  - `error.log`：异常堆栈
- 构建脚本用 180 秒 watchdog 等待自检进程；超时或非零退出会打印并保留上述日志（同时上传为 `GTD-Workbench-Windows-diagnostics` artifact），不会像之前那样挂 6 小时。
- workflow 设置了 20 分钟 job 超时、15 分钟构建步骤超时，失败后自动上传诊断日志。
- 构建脚本会为便携数据目录放 `data/README.txt`，确保 zip 解压后存在可写 `data/`。

## 6. 功能一致性清单

与 macOS 版共用代码，以下功能应保持一致：

- 收集箱、项目/行动项、今日计划、三种来源、责任、耗时
- 任务/项目双击改名、悬停提示、拖拽（今日/项目/四象限）
- DDL 提醒、一键加入今日、DDL 排序/筛选、全局 DDL 一览
- 普通任务重复规则、周期任务工作池（模板 + 提前生成条数）
- 日终复盘、历史回看、四象限、备份导出/导入
- 本地 SQLite 自动保存、单实例
- 任务 / 项目详情侧边栏、收集项编辑、周期模板编辑自动保存
- 任务详情「进展 & 下一步」粘贴截图；历史日期未完成任务加入今日
- 窗口 / 弹窗滚动锁定与内部滚动区隔离
- Windows 开机自启动（数据管理里开启 / 关闭，写当前用户启动文件夹，不写注册表、不需要 admin）

需要 Windows 实测确认的差异点：

- 原生窗口（WebView2）与浏览器降级模式
- 中文/DPI 125% / 150% 显示
- 备份导出保存对话框（默认下载目录）、导入文件选择在 WebView2 中的行为
- SmartScreen 提示与无 admin 启动
- 便携 `data/` 目录写入与迁移

## 7. 验收清单（Windows 干净环境）

- [ ] 无 Python、无管理员账号，解压后双击可运行
- [ ] 不触发 UAC / 不需要安装
- [ ] 有 WebView2 时打开原生窗口；移除/无运行时降级浏览器可用
- [ ] 所有 macOS 功能可操作（按第 6 节）
- [ ] 数据写入 `data/gtd.sqlite`，重启不丢
- [ ] 备份导出可用：原生窗口弹出保存对话框，默认到系统下载目录；导入可用；mac ↔ Windows 数据可迁移
- [ ] DPI 125%/150% 不模糊、不溢出
- [ ] 单实例：重复双击不会启动第二个服务
- [ ] 数据管理里开启开机自启动后，重新登录 Windows 会自动启动；关闭后不再启动
- [ ] 移动便携目录后首次运行，开机自启动项会自动指向新路径
- [ ] 日志/异常写入 `data/error.log`

## 8. 已知风险

- **WebView2 运行时**：极少数精简系统缺失，已用浏览器模式兜底；原生窗口依赖它。
- **SmartScreen / 杀软**：未签名 PyInstaller exe 可能被提示或误报；后续可代码签名。
- **备份下载**：已为原生窗口启用 pywebview `ALLOW_DOWNLOADS`；Windows WebView2 会弹出保存对话框，默认定位到系统下载目录。仍需真机验收；若 WebView2 仍无法保存，再改为原生文件对话框。
- **CI 首次构建**：pywebview/pythonnet 的 PyInstaller 隐藏依赖需要在 Windows 首次构建时根据日志修正。
- **无 Windows 构建环境时**：只能准备代码和 CI，无法在 macOS 上产出 exe。

## 9. 已知问题与排查记录

### 2026-12-31 快速收集补充详细信息与筛选多选

- 迭代内容：
  - 快速收集弹窗选择「加入今日 / 工作池」时提供默认折叠的「补充详细信息」：状态、计划完成日期与「进展 & 下一步」备注均为可选，只对当前条目生效；选「收集箱」时仍只有备注
  - 今日工作台与项目工作池表头筛选改为多选勾选面板（同列任一命中、跨列且），项目 DDL 筛选支持多选，清除筛选统一重置
  - 版本号升至 0.6.0（含 0.5.0 表头多选迭代）
- 构建：run [52932373771](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/52932373771)（commit `36ecc09`）成功：版本号检查通过（0.6.0）、pytest 46 项通过、`--smoke-test` 通过（`Smoke test: OK port=57290 version=0.6.0`）
- 新 asset：`GTD-Workbench-win-x64-portable.zip`，24,851,999 字节，SHA256 `7561de062726bf32efc1544d17ad0efe7c0ab7b0affaba299c88a9e7a0d20a17`；已替换旧 asset 并更新 release notes
- 已核对包内 `web/assets/app.js`、`api.js`、`style.css`、`web/index.html` 与当前仓库一致（仅 CRLF 差异）；exe 版本资源 `FileVersion` / `ProductVersion` 为 `0.6.0`，`VERSION.txt` 记录 `0.6.0` / commit `36ecc09` / built `2026-12-31T08:35:57Z`
- 说明：本地 workflow 文件新增的「Verify version」步骤（CI 启动时校验版本号并写入 job summary）因推送 token 缺少 `workflow` scope 尚未提交到远端，需用具备该权限的账号推送 `.github/workflows/build-windows.yml`；构建脚本本身已包含版本号校验，不影响产物
- 仍需真机验收：快速收集「补充详细信息」的展开 / 填写 / 重置行为、多选筛选面板交互、原生窗口、DPI、WebView2 降级、SmartScreen、保存对话框、开机自启动真机行为

### 2026-12-26 页面内查找、垃圾箱、版本号与悬停颜色

- 迭代内容：
  - Web 页面内查找：`Ctrl+F` / `⌘+F` 打开查找条，支持高亮全部匹配、当前匹配强调、匹配计数、上一个 / 下一个、无结果提示与 `Esc` 关闭；页面切换与弹窗 / 抽屉变化后自动刷新
  - 删除与垃圾箱：项目 / 任务右键删除后进入垃圾箱，可恢复、永久删除或清空；删除项目时连同行动项与当日计划记录归档；数据格式升至 4，旧数据自动迁移
  - 版本号管理：应用版本统一来自 `app/src/gtd_app/_version.py`；侧边栏、帮助页与窗口标题显示版本；Windows exe 写入版本资源，包内附带 `VERSION.txt`
  - 工作项表格行与四象限卡片的悬停背景改为更明显的浅蓝色，多选选中行底色加深
- 构建：run [51900189757](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/51900189757)（commit `9f622a2`）成功：版本号检查通过（0.4.1）、pytest 46 项通过、`--smoke-test` 通过（`Smoke test: OK port=50325 version=0.4.1`）
- 新 asset：`GTD-Workbench-win-x64-portable.zip`，24,842,895 字节，SHA256 `2e91e304145b2b8f6c658ec92cb6ffd2d6801f38976a4acc58ff7be2c3f17a00`；已替换旧 asset 并更新 release notes
- 已核对包内 `web/assets/app.js`、`web/assets/style.css` 包含页面内查找与悬停颜色改动；`VERSION.txt` 记录 `0.4.1` / commit `9f622a2` / built `2026-12-26T05:02:27Z`
- 仍需真机验收：页面内查找在 WebView2 原生窗口中的交互、垃圾箱恢复流程、版本号显示、悬停 / 选中行颜色、原生窗口、DPI、WebView2 降级、SmartScreen、保存对话框、开机自启动真机行为

### 2026-12-15 首次构建：自检挂起 6 小时

- 现象：PyInstaller 构建成功（约 1 分钟），随后打包产物 `--smoke-test` 不退出且无输出；job 挂到 6 小时上限被自动取消，zip 未上传。
- 原因：exe 是 `--windowed`，没有控制台；脚本用 `Start-Process -Wait` 无限等待，且启动失败时可能弹出 CI 上不可见的 Windows 消息框。旧版脚本也没有捕获 `error.log`。
- 修复（2026-12-17）：
  - 启动器把启动过程写入 `runtime.log`，异常写入 `error.log`；`--smoke-test` 结果写入 `smoke-test.log`
  - windowed 模式下把 stdout/stderr 重定向到 `runtime.log`
  - `--smoke-test` / `--no-window` 不再弹出消息框、不抢占单实例锁
  - `run_app.py` 捕获入口级异常写 `error.log`，避免 PyInstaller 错误弹窗阻塞
  - 构建脚本 180 秒 watchdog、失败时打印并保留诊断日志
  - workflow 20 分钟超时 + 失败时上传诊断 artifact
- 后续：如果再次失败，直接看 `GTD-Workbench-Windows-diagnostics` 里的 `runtime.log` 最后几行。

### 2026-12-17 重跑通过

- run [50096764874](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/50096764874)（commit `1b6756f`）：
  - PyInstaller 构建成功
  - `Smoke test: OK port=63372`
  - 产物 `GTD-Workbench-win-x64-portable.zip`，23.7 MB，artifact 24.6 MB
  - 解压后：`GTD Workbench.exe`（8.0 MB）+ `_internal/`（46 MB 解压后总计）+ `data/README.txt` + `README-Windows.txt`
- 说明：旧版挂起的直接原因未能从旧日志中确认（windowed 模式没有控制台输出，唯一线索是取消时 `GTD Workbench` 进程仍在运行）。本次修复同时消除了「隐藏弹窗/无限等待」与「无日志」两个问题；单实例锁另由 Windows runner 上的 pytest 验证通过（run 50103866016）。
- tag `v0.1.0-win-preview` 触发的 run [50107393813](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/50107393813) 同样成功。
- 已发布 [GitHub Release v0.1.0-win-preview](https://github.com/Kamin-Wu/gtd-workbench/releases/tag/v0.1.0-win-preview)（pre-release），asset 24.8 MB，SHA256 `11697f68…11e3ff6`。
- 仍需真机验收：原生窗口、WebView2 降级、DPI、下载/导入对话框、SmartScreen、单实例交互。

### 2026-12-23 同步项目表头筛选与 Web 多设备改动

- 迭代内容：
  - 项目工作池行动项清单支持表头排序（行动项 / 责任 / 四象限 / 优先级 / 状态）和筛选（责任 / 四象限 / 优先级 / 状态），保留 DDL 排序 / 筛选；修改属性时保持当前行顺序
  - 同步 Web 服务器 / 多设备访问改动：访问口令登录、空闲时自动拉取其他设备的更新、多端同步并发保护；桌面便携版仍使用本地 SQLite，跨设备共享需部署 Web 模式
- 构建：run [51267020720](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/51267020720)（commit `a02a59f`）成功：pytest 34 项通过、`--smoke-test` 通过（`OK port=64962`）
- 新 asset：`GTD-Workbench-win-x64-portable.zip`，24,825,349 字节，SHA256 `ead872bbac6548afeb406a3c7a9a83761c1205d782bf356bba094985e9e8b335`；已替换旧 asset 并更新 release notes
- 已核对打包产物中的 `web/assets/app.js`、`api.js`、`style.css`、`index.html` 与当前仓库一致（仅 Windows checkout 的 CRLF 差异）
- 仍需真机验收：项目表头筛选 / 排序交互、原生窗口、DPI、WebView2 降级、SmartScreen、保存对话框、开机自启动真机行为

### 2026-12-22 修复抽屉滚动并增加今日表头筛选

- 迭代内容：
  - 抽屉 / 弹窗的 head/body/foot 实际包在 `<form>` 内；之前只给外层 `drawer`/`modal` 设置 flex 列布局，form 仍是普通块元素，导致 body 的 `flex:1` 失效、没有滚动条。本次给 `form` 包装层补上 flex 列布局
  - 今日工作台表头下方增加筛选栏：项目 / 责任 / 四象限 / 优先级 / 状态 / 当日耗时；工作项列不放筛选，放「清除筛选」入口
- 构建：run [51057224192](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/51057224192)（commit `d20a0b9`）成功：pytest 30 项通过、`--smoke-test` 通过（`OK port=51005`）
- 新 asset：`GTD-Workbench-win-x64-portable.zip`，24,822,132 字节，SHA256 `5ce0839c3909c08876bde579e7bee9318b2012a40e8d618c8a8b8db77897073b`；已替换旧 asset 并更新 release notes
- 仍需真机验收：抽屉 / 弹窗实际滚动、筛选栏布局、原生窗口、DPI、WebView2 降级、SmartScreen、保存对话框、开机自启动真机行为

### 2026-12-22 再次更新便携包（排序与备份导出修复）

- 迭代内容：
  - 今日工作台修改任务属性后保持当前行顺序，显式排序 / 切换日期 / 重新进入页面后再重排
  - 原生窗口启用 pywebview `ALLOW_DOWNLOADS`，修复「导出备份」被默认拦截的问题；Windows 导出会弹出保存对话框并默认定位到系统下载目录
- 构建：run [51028362909](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/51028362909)（commit `b63eed7`）成功：pytest 30 项通过、`--smoke-test` 通过（`OK port=57150`）
- 新 asset：`GTD-Workbench-win-x64-portable.zip`，24,819,958 字节，SHA256 `a933d6dd36d3cd54efe2073cba27fdea5e1e351c55a05a09c8889dad99b04c7e`；已替换旧 asset 并更新 release notes
- 仍需真机验收：导出保存对话框与文件落盘、原生窗口、DPI、WebView2 降级、SmartScreen、开机自启动真机行为

### 2026-12-22 更新便携包（体验优化）

- 迭代内容：
  - 澄清为任务时可选择同时加入今日工作台
  - 今日工作台任务可移出；历史日期未完成任务可单项或批量加入今日
  - 任务详情支持直接粘贴图片（最多 9 张），可预览 / 移除，随本地 SQLite 与 JSON 备份保存
  - 任务 / 项目详情、收集项编辑、周期模板编辑自动保存
  - 修复抽屉 / 弹窗与主页面滚动条冲突，内部滚动区独立滚动
- 构建：run [51023532586](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/51023532586)（commit `317661b`）成功：pytest 通过、PyInstaller 打包、`--smoke-test` 自检通过（`OK port=60641`）
- 新 asset：`GTD-Workbench-win-x64-portable.zip`，24,819,521 字节，SHA256 `d1ed53f000f8d353104d9f32e95e76c5a5dddaed514f6463c7c134938f750f7e`；已替换旧 asset 并更新 release notes
- 仍需真机验收：原生窗口、WebView2 降级、DPI、下载/导入对话框、SmartScreen、开机自启动真机行为

### 2026-12-22 更新便携包（功能迭代）

- 迭代内容：
  - 收集 / 录入默认四象限为「不重要 · 不紧急」、优先级为「低」
  - 今日工作台默认按优先级排序，表头支持点击自定义排序与升降序切换
  - Windows 数据管理新增开机自启动开关（当前用户启动文件夹，无需 admin、不写注册表；便携目录移动后启动时自动刷新路径）
- 先验证 Windows 编译：
  - run [50846251633](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/50846251633)（commit `01a7ebf`）成功，确认 Windows 构建链路正常
- 最终构建：
  - run [50847248284](https://github.com/Kamin-Wu/gtd-workbench/actions/runs/50847248284)（commit `2e50025`）成功：pytest 25 项通过、PyInstaller 打包、`--smoke-test` 自检通过
  - 新 asset：`GTD-Workbench-win-x64-portable.zip`，24,812,514 字节，SHA256 `7b44808983aeb7d4e3e7d542e60e553c41336cc8f23cd0ac36cecff5bb0bfbff`
  - 已更新到现有 [v0.1.0-win-preview](https://github.com/Kamin-Wu/gtd-workbench/releases/tag/v0.1.0-win-preview) release，替换旧 asset
- 仍需真机验收：开机自启动在真实 Windows 登录后的行为、移动便携目录后的路径刷新、以及上一节列出的桌面交互项。
