@echo off
cd /d "%~dp0"
where py >nul 2>&1
if not errorlevel 1 (
  py -3 tools\check_install.py
) else (
  python tools\check_install.py
)
pause
