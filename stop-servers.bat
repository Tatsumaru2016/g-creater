@echo off
chcp 65001 >nul
echo.
echo  G.creater - stop dev servers (ports 5173-5175, 4173-4175)
echo.
call "%~dp0scripts\free-dev-ports.bat"
echo [INFO] Done. You can start again with start-test-both.bat
echo.
pause
