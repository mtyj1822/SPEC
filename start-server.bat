@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" (
  set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
)

set "PORT=5173"
set "URL=http://127.0.0.1:%PORT%/"
set "NO_PAUSE=0"
set "NO_OPEN=0"
for %%A in (%*) do (
  if "%%~A"=="--no-pause" set "NO_PAUSE=1"
  if "%%~A"=="--no-open" set "NO_OPEN=1"
)

for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  echo [Midgard Floor] Server is already running on %URL% ^(PID %%p^).
  if "%NO_OPEN%"=="0" start "" "%URL%"
  goto :done
)

echo [Midgard Floor] Starting dev server at %URL% ...
start "MidgardFloorServer" /min cmd /c "set PATH=%PATH%&& npm.cmd run dev -- --host 127.0.0.1 --port %PORT%"

set /a tries=0
:wait_loop
set /a tries+=1
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  echo [Midgard Floor] Server is ready at %URL% ^(PID %%p^).
  if "%NO_OPEN%"=="0" start "" "%URL%"
  goto :done
)
if %tries% geq 20 (
  echo [Midgard Floor] Timed out waiting for port %PORT%. Check the minimized "MidgardFloorServer" window.
  goto :done
)
ping -n 2 127.0.0.1 >nul
goto :wait_loop

:done
if "%NO_PAUSE%"=="1" exit /b 0
pause
