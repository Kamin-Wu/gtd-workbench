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
& $VenvPython scripts\version.py check
if ($LASTEXITCODE -ne 0) { throw "version check failed" }
$Version = (& $VenvPython scripts\version.py show).Trim()
if ($LASTEXITCODE -ne 0) { throw "version read failed" }
Write-Host "Version: $Version"
& $VenvPython -m pytest -q
if ($LASTEXITCODE -ne 0) { throw "pytest failed" }

Remove-Item -Recurse -Force "$Root\build", "$Root\dist", "$Root\GTD Workbench.spec" -ErrorAction SilentlyContinue
$env:PYINSTALLER_CONFIG_DIR = Join-Path $Root ".pyinstaller-windows"

$VersionFile = Join-Path $env:TEMP ("gtd-workbench-version-" + [guid]::NewGuid().ToString("N") + ".txt")
& $VenvPython scripts\version.py win-version-file --output $VersionFile
if ($LASTEXITCODE -ne 0) { throw "version resource generation failed" }

& $VenvPython -m PyInstaller `
    --noconfirm `
    --clean `
    --windowed `
    --name "GTD Workbench" `
    --icon "assets\app.ico" `
    --version-file $VersionFile `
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
Remove-Item $VersionFile -Force -ErrorAction SilentlyContinue

$AppDir = Join-Path $Root "dist\GTD Workbench"
$Exe = Join-Path $AppDir "GTD Workbench.exe"
if (-not (Test-Path $Exe)) { throw "GTD Workbench.exe was not produced" }

# ---------------------------------------------------------------------------
# Smoke test the packaged app before zipping it.
#
# The exe is built with --windowed, so it has no console and CI cannot see its
# output. The launcher therefore writes smoke-test.log / runtime.log / error.log
# into the data directory. Watchdog the process so a hung windowed exe cannot
# block the job for hours; on failure print and preserve the diagnostics.
# ---------------------------------------------------------------------------
$LogDir = Join-Path $Root "dist\build-logs"
New-Item -ItemType Directory -Path $LogDir -Force | Out-Null
$SmokeData = Join-Path $env:TEMP ("gtd-workbench-smoke-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $SmokeData -Force | Out-Null

function Get-SmokeDiagnostics {
    foreach ($name in @("smoke-test.log", "runtime.log", "error.log")) {
        $path = Join-Path $SmokeData $name
        if (Test-Path $path) {
            Write-Host "----- $name -----"
            Get-Content $path -Tail 100 | ForEach-Object { Write-Host $_ }
            Copy-Item $path (Join-Path $LogDir $name) -Force
        }
    }
    Write-Host "----- process list -----"
    Get-Process "GTD Workbench" -ErrorAction SilentlyContinue | ForEach-Object {
        Write-Host ("pid={0} name={1} started={2}" -f $_.Id, $_.ProcessName, $_.StartTime)
    }
}

function Stop-GtdProcesses {
    Get-Process "GTD Workbench" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
}

Stop-GtdProcesses
Remove-Item (Join-Path $SmokeData "smoke-test.log") -ErrorAction SilentlyContinue

$env:GTD_DATA_DIR = $SmokeData
$env:GTD_LOG_LEVEL = "info"
$proc = $null
$timedOut = $false
$exitCode = $null
try {
    $proc = Start-Process -FilePath $Exe -ArgumentList "--smoke-test" -PassThru
    if (-not $proc.WaitForExit(180000)) {
        $timedOut = $true
    } else {
        $proc.Refresh()
        $exitCode = $proc.ExitCode
    }
} finally {
    if ($proc -and -not $proc.HasExited) {
        try { $proc.Kill($true) } catch { try { taskkill /F /T /PID $proc.Id | Out-Null } catch { } }
    }
    Remove-Item Env:GTD_DATA_DIR -ErrorAction SilentlyContinue
    Remove-Item Env:GTD_LOG_LEVEL -ErrorAction SilentlyContinue
}

if ($timedOut) {
    Get-SmokeDiagnostics
    Stop-GtdProcesses
    throw "packaged smoke test timed out after 180s"
}
if ($exitCode -ne 0) {
    Get-SmokeDiagnostics
    Stop-GtdProcesses
    throw "packaged smoke test failed with exit code $exitCode"
}

$SmokeLog = Join-Path $SmokeData "smoke-test.log"
$SmokeText = ""
if (Test-Path $SmokeLog) { $SmokeText = (Get-Content $SmokeLog -Raw).Trim() }
if ($SmokeText -notmatch "^OK") {
    Get-SmokeDiagnostics
    Stop-GtdProcesses
    throw "packaged smoke test did not write OK (got: '$SmokeText')"
}
Write-Host "Smoke test: $SmokeText"
Copy-Item (Join-Path $SmokeData "runtime.log") (Join-Path $LogDir "runtime.log") -Force -ErrorAction SilentlyContinue
Stop-GtdProcesses
Remove-Item -Recurse -Force $SmokeData -ErrorAction SilentlyContinue

# ---------------------------------------------------------------------------
# Portable data directory + instructions + zip.
# ---------------------------------------------------------------------------
$DataDir = Join-Path $AppDir "data"
New-Item -ItemType Directory -Path $DataDir -Force | Out-Null
$DataReadme = @"
GTD 工作台数据目录。

gtd.sqlite       主数据库
runtime.log      启动与运行日志（排查问题用）
error.log        最近一次启动异常（如有）

这个目录让应用以「便携模式」运行：数据跟着程序目录走。
移动整个文件夹即可迁移；也请在「数据管理」里定期导出 JSON 备份。
"@
Set-Content -Path (Join-Path $DataDir "README.txt") -Value $DataReadme -Encoding UTF8
Copy-Item -Path (Join-Path $Root "README-Windows.txt") -Destination (Join-Path $AppDir "README-Windows.txt") -Force
& $VenvPython scripts\version.py build-info --output (Join-Path $AppDir "VERSION.txt")
if ($LASTEXITCODE -ne 0) { throw "build info generation failed" }

$Zip = Join-Path $Root "dist\GTD-Workbench-win-x64-portable.zip"
Compress-Archive -Path $AppDir -DestinationPath $Zip -Force
Write-Host ""
Write-Host "Built: $Zip"
Write-Host ("Size: {0:N1} MB" -f ((Get-Item $Zip).Length / 1MB))
