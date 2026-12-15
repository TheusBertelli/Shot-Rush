@echo off
cd /d "%~dp0..\.."
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
chcp 65001 >nul
where node >nul 2>&1 || (echo Node.js 22.12+ nao encontrado. & goto fail)
node tools\desktop\desktop-preflight.mjs --prepared
if errorlevel 1 goto fail
call npm run dist:win
if errorlevel 1 goto fail
echo Consulte os executaveis na pasta dist.
pause
exit /b 0
:fail
echo Falha na operacao. Confira a mensagem acima e INSTALACAO.md.
pause
exit /b 1
