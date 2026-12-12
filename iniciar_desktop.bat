@echo off
cd /d "%~dp0"
if not exist node_modules\electron\install.js (echo Execute preparar_desktop.bat primeiro. & pause & exit /b 1)
echo Verificando o Electron...
node node_modules\electron\install.js
if errorlevel 1 (echo Falha ao preparar Electron. Confira a mensagem acima. & pause & exit /b 1)
call npm run desktop
if errorlevel 1 pause
