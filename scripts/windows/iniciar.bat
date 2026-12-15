@echo off
setlocal
cd /d "%~dp0..\.."
chcp 65001 >nul
set "HOST=127.0.0.1"
call scripts\windows\run-python.bat -B -m server.app
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" echo Falha na operacao. Consulte a mensagem acima e INSTALACAO.md.
pause
exit /b %RESULT%
