@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
set "PORT=5173"
set "URL=http://127.0.0.1:%PORT%/"

:menu
cls
set "STATUS=STOPPED"
set "SERVER_PID=-"
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  set "STATUS=RUNNING"
  set "SERVER_PID=%%p"
)

echo ========================================
echo   Midgard Floor - Dev Server Manager
echo ========================================
echo   Status : %STATUS% ^(PID: %SERVER_PID%^)
echo   URL    : %URL%
echo ========================================
echo   [1] Start Server (and open browser)
echo   [2] Stop Server
echo   [3] Restart Server
echo   [4] Open Browser
echo   [0] Exit
echo ========================================
set /p "CHOICE=Select option: "

if "%CHOICE%"=="1" (
  call "%~dp0start-server.bat" --no-pause
  ping -n 3 127.0.0.1 >nul
  goto :menu
)
if "%CHOICE%"=="2" (
  call "%~dp0stop-server.bat" --no-pause
  ping -n 3 127.0.0.1 >nul
  goto :menu
)
if "%CHOICE%"=="3" (
  call "%~dp0stop-server.bat" --no-pause
  call "%~dp0start-server.bat" --no-pause
  ping -n 3 127.0.0.1 >nul
  goto :menu
)
if "%CHOICE%"=="4" (
  start "" "%URL%"
  goto :menu
)
if "%CHOICE%"=="0" exit /b 0
goto :menu
