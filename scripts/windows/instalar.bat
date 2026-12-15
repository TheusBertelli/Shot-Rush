@echo off
setlocal
cd /d "%~dp0..\.."
chcp 65001 >nul
echo Preparando Three.js local. Se ja estiver valido, nenhum download sera feito.
call scripts\windows\run-python.bat -B -m server.setup_assets
set "RESULT=%ERRORLEVEL%"
if not "%RESULT%"=="0" echo Falha na operacao. Consulte a mensagem acima e INSTALACAO.md.
pause
exit /b %RESULT%
