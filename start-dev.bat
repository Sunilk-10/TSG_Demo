@echo off
title TSG Website - Dev Server
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js is not installed. Download the LTS version from https://nodejs.org , install it, then run this file again.
  echo.
  pause
  exit /b 1
)

echo Node version:
node -v

if not exist node_modules (
  echo.
  echo Installing dependencies - first run only, this can take a minute...
  call npm install
  if errorlevel 1 (
    echo npm install failed. See the messages above.
    pause
    exit /b 1
  )
)

echo.
echo  Website:      http://localhost:5173
echo  Admin panel:  http://localhost:5173/admin
echo  Keep this window open. Press Ctrl+C to stop.
echo.
start "" cmd /c "timeout /t 5 >nul & start http://localhost:5173"
call npm run dev
pause
