@echo off
cd /d "%~dp0"
where npm >nul 2>&1 || (echo Instale Node.js 22.12+ em um ambiente autorizado. & pause & exit /b 1)
call npm install --no-audit --no-fund
if errorlevel 1 (echo Falha ao instalar dependencias. Confira a conexao e certificados. & pause & exit /b 1)
echo Verificando e baixando o executavel do Electron...
node node_modules\electron\install.js
if errorlevel 1 (echo Falha ao baixar ou extrair Electron. Confira a mensagem acima. & pause & exit /b 1)
if not exist node_modules\electron\dist\electron.exe (echo Executavel Electron nao encontrado apos o download. & pause & exit /b 1)
call npm run prepare:desktop
if errorlevel 1 (pause & exit /b 1)
echo Preparacao concluida. Execute iniciar_desktop.bat.
pause
