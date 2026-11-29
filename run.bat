@echo off
title Flux PDCA Kanban
cd /d "%~dp0WeeklyKanbanBoard"

rem ---- Node.js check ----
where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Install Node.js LTS 20.19+ or 22.12+ first:
  echo         https://nodejs.org/
  pause
  exit /b 1
)

rem ---- first run: install dependencies ----
if not exist node_modules (
  echo [1/2] First run: installing dependencies, please wait...
  call npm install
  if errorlevel 1 (
    echo [ERROR] npm install failed. On restricted networks try a mirror:
    echo         npm config set registry https://registry.npmmirror.com
    pause
    exit /b 1
  )
)

rem ---- port 5173 pre-check ----
netstat -ano | findstr /c:":5173 " | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo [INFO] Port 5173 is already in use - the board may already be running.
  echo        Close the running instance and try again.
  pause
  exit /b 1
)

rem ---- start dev server + open browser ----
echo [2/2] Starting: http://127.0.0.1:5173/  (browser opens automatically)
echo       Close this window to stop the server.
call npm run dev -- --open
if errorlevel 1 (
  echo [ERROR] Startup failed - see the output above.
  pause
)
