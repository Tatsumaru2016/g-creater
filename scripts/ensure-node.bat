@echo off
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found. Install from https://nodejs.org/
    exit /b 1
)
where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm not found.
    exit /b 1
)
if not exist "%~dp0..\node_modules\" (
    echo [INFO] First run: npm install...
    pushd "%~dp0.."
    call npm install
    if errorlevel 1 (
        popd
        exit /b 1
    )
    popd
    echo.
)
exit /b 0
