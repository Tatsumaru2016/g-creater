@echo off
chcp 65001 >nul
setlocal EnableExtensions

cd /d "%~dp0"
title G.creater

echo.
echo  G.creater - Pixel Art Editor
echo  =============================
echo.

call "%~dp0scripts\ensure-node.bat"
if errorlevel 1 (
    pause
    exit /b 1
)

echo [INFO] 通常開発（フル相当）を起動します — :5173
echo [INFO] テストは start-test-both.bat を使ってください。
echo [INFO] 終了: Ctrl+C
echo.

call npm run dev -- --open

if errorlevel 1 (
    echo.
    echo [ERROR] サーバーの起動に失敗しました。
    pause
    exit /b 1
)

endlocal
