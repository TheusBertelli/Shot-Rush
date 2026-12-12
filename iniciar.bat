@echo off
cd /d "%~dp0"
set "HOST=127.0.0.1"
where py >nul 2>&1
if not errorlevel 1 (
  py -3 -m server.app
) else (
  python -m server.app
)
pause
