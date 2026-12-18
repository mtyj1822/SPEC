@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

set "PORT=5173"
set "STOPPED=0"

for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  if not "%%p"=="0" (
    echo [Midgard Floor] Stopping server ^(PID %%p^)...
    taskkill /F /T /PID %%p >nul 2>&1
    set "STOPPED=1"
  )
)

taskkill /F /T /FI "WINDOWTITLE eq MidgardFloorServer*" >nul 2>&1

if "%STOPPED%"=="1" (
  echo [Midgard Floor] Server stopped.
) else (
  echo [Midgard Floor] No server running on port %PORT%.
)

if "%~1"=="--no-pause" exit /b 0
pause
