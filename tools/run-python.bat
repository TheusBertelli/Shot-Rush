@echo off
setlocal
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
py -3 -X utf8 -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>&1
if not errorlevel 1 goto launcher
python -X utf8 -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>&1
if not errorlevel 1 goto direct
echo Python 3.10 ou superior nao encontrado. Instale em um ambiente autorizado.
exit /b 1
:launcher
py -3 -X utf8 %*
exit /b %ERRORLEVEL%
:direct
python -X utf8 %*
exit /b %ERRORLEVEL%
