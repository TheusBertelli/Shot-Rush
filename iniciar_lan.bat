@echo off
cd /d "%~dp0"
set "HOST=0.0.0.0"
where py >nul 2>&1
if not errorlevel 1 (
  py -3 -m server.app
) else (
  python -m server.app
)
pause
