@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title G.creater Web Demo

echo.
echo  G.creater - Web Demo test
echo  http://localhost:5173
echo.

call "%~dp0scripts\ensure-node.bat"
if errorlevel 1 (
    pause
    exit /b 1
)

call "%~dp0scripts\free-dev-ports.bat" 5173
echo [INFO] Starting Web Demo...
call npm run dev:web-demo
if errorlevel 1 (
    echo [ERROR] Failed to start.
    pause
    exit /b 1
)
endlocal
