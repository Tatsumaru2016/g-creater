@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title G.creater Trial

echo.
echo  G.creater - Trial test
echo  http://localhost:5174
echo.

call "%~dp0scripts\ensure-node.bat"
if errorlevel 1 (
    pause
    exit /b 1
)

call "%~dp0scripts\free-dev-ports.bat" 5174
echo [INFO] Starting Trial...
call npm run dev:trial
if errorlevel 1 (
    echo [ERROR] Failed to start.
    pause
    exit /b 1
)
endlocal
