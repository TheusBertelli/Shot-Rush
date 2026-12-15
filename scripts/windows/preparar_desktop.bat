@echo off
cd /d "%~dp0..\.."
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
chcp 65001 >nul
where node >nul 2>&1 || (echo Node.js 22.12+ nao encontrado. & goto fail)
where npm >nul 2>&1 || (echo npm nao encontrado. & goto fail)
node tools\desktop\desktop-preflight.mjs
if errorlevel 1 goto fail
if not exist node_modules\electron\install.js goto deps
if not exist node_modules\electron-builder\cli.js goto deps
if not exist node_modules\three\build\three.module.js goto deps
node -e "const p=require('./package.json'); for(const [n,v] of Object.entries(p.devDependencies)) if(require('./node_modules/'+n+'/package.json').version!==v) process.exit(1)"
if errorlevel 1 goto deps
goto electron
:deps
call npm install --no-audit --no-fund
if errorlevel 1 goto fail
:electron
if not exist node_modules\electron\dist\electron.exe (
  node node_modules\electron\install.js
  if errorlevel 1 goto fail
)
call npm run prepare:desktop
if errorlevel 1 goto fail
node tools\desktop\desktop-preflight.mjs --prepared
if errorlevel 1 goto fail
echo Preparacao concluida. Execute iniciar_desktop.bat.
pause
exit /b 0
:fail
echo Falha na operacao. Confira a mensagem acima e INSTALACAO.md.
pause
exit /b 1
