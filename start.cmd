@echo off
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install it from https://nodejs.org/
  pause
  exit /b 1
)

echo Starting Roda Lab...
echo Open http://127.0.0.1:4173 in your browser.
node server.js

