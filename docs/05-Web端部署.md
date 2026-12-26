# Web 端 / 服务器部署

> 状态：Web 服务器模式与多设备访问已支持。
> 最后更新：2026-12-22

## 1. 能力说明

复用同一套 FastAPI + SQLite + 现有 Web UI：

```
浏览器（Mac / Windows / Android）
        ↓ HTTPS（建议）
反向代理 / 云服务器
        ↓
FastAPI + SQLite（同一个 GTD 数据目录）
```

- 服务器启动后，Mac、Windows、Android 手机用浏览器打开同一个地址即可维护同一份工作计划。
- 访问需要口令；口令通过环境变量 `GTD_TOKEN` 设置。
- Web 页面会在后台检查数据修订号变化：当前标签页空闲、没有打开抽屉或弹窗、没有正在编辑的输入框时，自动拉取其他设备的更新。
- 应用版本号显示在侧边栏与「帮助与说明」页，也可通过 `GET /api/health` 获取（需带访问口令）；版本号来自运行中的代码，升级部署后刷新页面即可看到新版本。
- 桌面版（macOS / Windows exe）仍然使用自己的本地数据库；要跨设备共享，请统一使用 Web 地址。

## 2. Docker Compose 部署（推荐）

仓库根目录自带 `Dockerfile` 和 `docker-compose.yml`。

```bash
# 1. 准备访问口令（生成一个足够长的随机值）
openssl rand -hex 24

# 2. 创建 .env，把口令写进去（把下面的值换成上一步的输出）
printf 'GTD_TOKEN=%s\n' 'replace-with-a-long-random-secret' > .env
chmod 600 .env

# 3. 构建并启动
docker compose up -d --build
```

浏览器打开 `http://<服务器IP>:8765/`。首次进入会要求输入 `GTD_TOKEN`。

数据保存在仓库根目录的 `data/gtd.sqlite`（Compose 映射到容器 `/data`），备份这个目录即可迁移。

> 建议把端口改为只监听本机，再通过反向代理暴露：
>
> ```yaml
> ports:
>   - "127.0.0.1:8765:8765"
> ```

## 3. 直接运行 Python 服务

```bash
cd app
python3.12 -m venv .venv
.venv/bin/pip install "fastapi>=0.115,<1" "uvicorn[standard]>=0.30,<1" "pydantic>=2.7,<3"

PYTHONPATH=src \
GTD_HOST=0.0.0.0 \
GTD_PORT=8765 \
GTD_TOKEN='替换为长随机口令' \
GTD_DATA_DIR=/var/lib/gtd-workbench \
.venv/bin/python -m gtd_app.main
```

也可以继续执行 `pip install -e .`（会安装桌面版依赖）；只部署 Web 时不需要 `pywebview`，上面三个依赖即可。

> 请通过 `python -m gtd_app.main` 启动，让服务按 `GTD_HOST` 判断是否需要口令。直接自行调用 uvicorn 并绑定公网地址会绕过这一步检查。

### 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `GTD_HOST` | `127.0.0.1` | 监听地址；设为 `0.0.0.0` 才允许其他设备访问 |
| `GTD_PORT` | `8765` | 监听端口 |
| `GTD_TOKEN` | 无 | Web 访问口令。`GTD_HOST` 不是本机地址时必填，否则服务启动失败 |
| `GTD_DATA_DIR` | 各平台用户数据目录 | SQLite 数据目录；服务器部署建议指向独立磁盘路径 |

### systemd 示例

```ini
[Unit]
Description=GTD Workbench Web
After=network.target

[Service]
WorkingDirectory=/opt/gtd-workbench/app
Environment=PYTHONPATH=src
Environment=GTD_HOST=127.0.0.1
Environment=GTD_PORT=8765
Environment=GTD_DATA_DIR=/var/lib/gtd-workbench
EnvironmentFile=/etc/gtd-workbench.env
ExecStart=/opt/gtd-workbench/app/.venv/bin/python -m gtd_app.main
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

## 4. 反向代理与 HTTPS

公网或不可信网络访问时，强烈建议加 HTTPS。Caddy 示例：

```caddyfile
gtd.example.com {
    reverse_proxy 127.0.0.1:8765
}
```

- 反向代理后仍设置 `GTD_TOKEN`；不要把无口令的页面直接暴露到公网。
- 建议把口令放在权限为 `600` 的环境文件（例如 `/etc/gtd-workbench.env`）中，不要把口令直接提交到仓库。
- 口令会保存在浏览器本地存储，退出登录入口在「数据管理」。
- 当前没有多用户账号、权限分级或共享编辑；它是个人 / 小团队共用的单一份数据。

## 5. 多设备同步

- 打开页面时读取最新状态；页面空闲时每 8 秒检查一次数据修订号（`/api/revision`，不是应用版本号），窗口重新获得焦点或从后台回来时也会立即检查。
- 如果本机有正在编辑的输入、已打开的抽屉或弹窗、正在拖拽，或保存还没完成，会等编辑结束再拉取，避免打断操作。
- 其他设备有更新时会自动刷新页面数据。
- 当前采用「最后一次保存为准」：不要在多个设备上同时修改同一份任务；需要严格并发合并时要改用操作级同步。

## 6. 数据、迁移与备份

- 数据文件：`$GTD_DATA_DIR/gtd.sqlite`（Docker 默认是 `/data/gtd.sqlite`，对应仓库根目录 `data/`）。
- Web 模式可以用「数据管理 → 导出备份」下载 JSON；导出的文件包含任务图片。
- 从桌面版迁移：桌面版导出 JSON → Web 版导入。
- 服务器恢复：把 `gtd.sqlite` 放回数据目录，或通过 Web 导入备份。
- 只运行一个服务进程（一个 uvicorn worker）；SQLite 是单文件本地数据库，不建议多 worker。

## 7. 手机访问

- Android 手机用浏览器打开同一个地址，输入口令即可使用。
- 窄屏下左侧导航会收窄为图标栏，表格横向滚动，抽屉和表单按钮可换行；数据管理入口仍然保留。
- iOS / Android 均可把地址保存为浏览器书签或主屏幕快捷方式；当前不是独立 App，也不是 PWA 安装包。
