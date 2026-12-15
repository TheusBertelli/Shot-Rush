@echo off
cd /d "%~dp0..\.."
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
chcp 65001 >nul
where node >nul 2>&1 || (echo Node.js 22.12+ nao encontrado. & goto fail)
node tools\desktop\desktop-preflight.mjs
if errorlevel 1 goto fail
if not exist node_modules\electron\dist\electron.exe (
  if not exist node_modules\electron\install.js (echo Execute preparar_desktop.bat primeiro. & goto fail)
  echo Electron ausente. Tentando preparar o executavel...
  node node_modules\electron\install.js
  if errorlevel 1 goto fail
)
call npm run prepare:desktop
if errorlevel 1 goto fail
node tools\desktop\desktop-preflight.mjs --prepared
if errorlevel 1 goto fail
node_modules\electron\dist\electron.exe .
if errorlevel 1 goto fail
exit /b 0
:fail
echo Falha na operacao. Confira a mensagem acima e INSTALACAO.md.
pause
exit /b 1
