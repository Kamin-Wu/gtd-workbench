$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host "== GTD Workbench Windows build =="
$Venv = Join-Path $Root ".venv"
$VenvPython = Join-Path $Venv "Scripts\python.exe"
if (-not (Test-Path $VenvPython)) {
    python -m venv $Venv
}

& $VenvPython -m pip install --upgrade pip
& $VenvPython -m pip install -e ".[dev]"
& $VenvPython -m pytest -q
if ($LASTEXITCODE -ne 0) { throw "pytest failed" }

Remove-Item -Recurse -Force "$Root\build", "$Root\dist", "$Root\GTD Workbench.spec" -ErrorAction SilentlyContinue
$env:PYINSTALLER_CONFIG_DIR = Join-Path $Root ".pyinstaller-windows"

& $VenvPython -m PyInstaller `
    --noconfirm `
    --clean `
    --windowed `
    --name "GTD Workbench" `
    --icon "assets\app.ico" `
    --paths src `
    --add-data "web;web" `
    --add-data "assets;assets" `
    --collect-submodules uvicorn `
    --collect-all webview `
    --collect-all pythonnet `
    --collect-all clr_loader `
    --hidden-import clr `
    --hidden-import tkinter `
    --hidden-import tkinter.ttk `
    --hidden-import tkinter.messagebox `
    --hidden-import uvicorn.logging `
    --hidden-import uvicorn.loops.auto `
    --hidden-import uvicorn.loops.asyncio `
    --hidden-import uvicorn.protocols.http.auto `
    --hidden-import uvicorn.protocols.http.h11_impl `
    --hidden-import uvicorn.protocols.http.httptools_impl `
    --hidden-import uvicorn.protocols.websockets.auto `
    --hidden-import uvicorn.protocols.websockets.websockets_impl `
    --hidden-import uvicorn.lifespan.on `
    run_app.py
if ($LASTEXITCODE -ne 0) { throw "PyInstaller failed" }

$AppDir = Join-Path $Root "dist\GTD Workbench"
$Exe = Join-Path $AppDir "GTD Workbench.exe"
if (-not (Test-Path $Exe)) { throw "GTD Workbench.exe was not produced" }

# Smoke test the packaged app before zipping it. Use a temp data directory so
# the portable data/ folder shipped to users stays empty.
$SmokeData = Join-Path $env:TEMP "gtd-workbench-smoke"
Remove-Item -Recurse -Force $SmokeData -ErrorAction SilentlyContinue
$env:GTD_DATA_DIR = $SmokeData
$proc = Start-Process -FilePath $Exe -ArgumentList "--smoke-test" -Wait -PassThru
Remove-Item Env:GTD_DATA_DIR -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force $SmokeData -ErrorAction SilentlyContinue
if ($proc.ExitCode -ne 0) { throw "packaged smoke test failed with exit code $($proc.ExitCode)" }

# Portable data directory + instructions.
$DataDir = Join-Path $AppDir "data"
New-Item -ItemType Directory -Path $DataDir -Force | Out-Null
$DataReadme = @"
GTD 工作台数据目录。

gtd.sqlite       主数据库
error.log        启动异常日志（如有）

这个目录让应用以「便携模式」运行：数据跟着程序目录走。
移动整个文件夹即可迁移；也请在「数据管理」里定期导出 JSON 备份。
"@
Set-Content -Path (Join-Path $DataDir "README.txt") -Value $DataReadme -Encoding UTF8
Copy-Item -Path (Join-Path $Root "README-Windows.txt") -Destination (Join-Path $AppDir "README-Windows.txt") -Force

$Zip = Join-Path $Root "dist\GTD-Workbench-win-x64-portable.zip"
Compress-Archive -Path $AppDir -DestinationPath $Zip -Force
Write-Host ""
Write-Host "Built: $Zip"
Write-Host ("Size: {0:N1} MB" -f ((Get-Item $Zip).Length / 1MB))
