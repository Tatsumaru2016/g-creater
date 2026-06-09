@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title G.creater Trial Preview

echo.
echo  G.creater - Trial build preview
echo  http://localhost:4174
echo.

call "%~dp0scripts\ensure-node.bat"
if errorlevel 1 (
    pause
    exit /b 1
)

call npm run serve:trial
if errorlevel 1 pause & exit /b 1
endlocal
