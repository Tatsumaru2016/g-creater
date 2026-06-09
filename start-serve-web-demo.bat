@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title G.creater Web Demo Preview

echo.
echo  G.creater - Web Demo build preview
echo  http://localhost:4173
echo.

call "%~dp0scripts\ensure-node.bat"
if errorlevel 1 (
    pause
    exit /b 1
)

call npm run serve:web-demo
if errorlevel 1 pause & exit /b 1
endlocal
