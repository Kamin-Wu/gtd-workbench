#!/usr/bin/env bash
# Build the macOS .app bundle with PyInstaller.
set -euo pipefail
cd "$(dirname "$0")/.."

# Keep PyInstaller cache inside the repo (sandbox-friendly).
export PYINSTALLER_CONFIG_DIR="$PWD/.pyinstaller"

if [ ! -x .venv/bin/pyinstaller ]; then
  echo "PyInstaller not found. Run: .venv/bin/pip install -e '.[dev]'"
  exit 1
fi

rm -rf build dist "GTD Workbench.spec"

.venv/bin/pyinstaller \
  --noconfirm \
  --clean \
  --windowed \
  --name "GTD Workbench" \
  --osx-bundle-identifier "com.kamin.gtd" \
  --icon "assets/app.icns" \
  --paths src \
  --add-data "web:web" \
  --add-data "assets:assets" \
  --collect-submodules uvicorn \
  --collect-submodules webview \
  --hidden-import "uvicorn.logging" \
  --hidden-import "uvicorn.loops.auto" \
  --hidden-import "uvicorn.loops.asyncio" \
  --hidden-import "uvicorn.loops.uvloop" \
  --hidden-import "uvicorn.protocols.http.auto" \
  --hidden-import "uvicorn.protocols.http.h11_impl" \
  --hidden-import "uvicorn.protocols.http.httptools_impl" \
  --hidden-import "uvicorn.protocols.websockets.auto" \
  --hidden-import "uvicorn.protocols.websockets.websockets_impl" \
  --hidden-import "uvicorn.lifespan.on" \
  run_app.py

# Ad-hoc signature so the local build runs without a developer certificate.
codesign --force --deep --sign - "dist/GTD Workbench.app"

echo
echo "Built: app/dist/GTD Workbench.app"
du -sh "dist/GTD Workbench.app"
