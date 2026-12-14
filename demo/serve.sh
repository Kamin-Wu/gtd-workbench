#!/usr/bin/env bash
# 启动 Demo 静态服务
# 用法：./demo/serve.sh [端口]
set -euo pipefail

cd "$(dirname "$0")"
PORT="${1:-5180}"

echo "GTD Demo → http://127.0.0.1:${PORT}"
echo "按 Ctrl+C 停止"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
