#!/usr/bin/env bash
# Run the app in development mode (FastAPI + browser).
set -euo pipefail
cd "$(dirname "$0")/.."
export GTD_DATA_DIR="${GTD_DATA_DIR:-$PWD/.data}"
export GTD_PORT="${GTD_PORT:-8765}"
exec .venv/bin/python -m gtd_app.main
