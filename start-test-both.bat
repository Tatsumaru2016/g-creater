@echo off
setlocal EnableExtensions
cd /d "%~dp0"

echo.
echo  G.creater - Web Demo + Trial (local test)
echo  Web Demo: http://localhost:5173
echo  Trial:    http://localhost:5174
echo.

call "%~dp0scripts\ensure-node.bat"
if errorlevel 1 (
    pause
    exit /b 1
)

echo [INFO] Freeing ports 5173 / 5174 if still in use...
call "%~dp0scripts\free-dev-ports.bat" 5173 5174

start "G.creater Web Demo" /D "%~dp0" cmd /k npm run dev:web-demo
timeout /t 3 /nobreak >nul
start "G.creater Trial" /D "%~dp0" cmd /k npm run dev:trial

echo.
echo [INFO] Two server windows opened. Stop each with Ctrl+C.
echo [INFO] In Web Demo, the trial button opens http://localhost:5174
echo.
pause
endlocal
