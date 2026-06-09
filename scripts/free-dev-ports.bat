@echo off
setlocal EnableExtensions
REM Free G.creater dev/preview ports (previous Vite/node left running)
if "%~1"=="" (
  set "PORTS=5173 5174 5175 4173 4174 4175"
) else (
  set "PORTS=%*"
)

for %%P in (%PORTS%) do call :free_one %%P
exit /b 0

:free_one
set "PORT=%~1"
for /f "tokens=5" %%i in ('netstat -ano 2^>nul ^| findstr ":%PORT% " ^| findstr "LISTENING"') do (
  if not "%%i"=="0" (
    echo [INFO] Port %PORT% in use - stopping PID %%i
    taskkill /F /PID %%i >nul 2>&1
  )
)
exit /b 0
