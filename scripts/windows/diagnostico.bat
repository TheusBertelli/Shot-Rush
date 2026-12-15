@echo off
setlocal
cd /d "%~dp0..\.."
chcp 65001 >nul
call scripts\windows\run-python.bat -B tools\maintenance\check_install.py
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" echo Falha na operacao. Consulte a mensagem acima e INSTALACAO.md.
pause
exit /b %RESULT%
