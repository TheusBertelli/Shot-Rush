@echo off
cd /d "%~dp0"
if not exist node_modules\electron\install.js (echo Execute preparar_desktop.bat primeiro. & pause & exit /b 1)
call npm run dist:win
if errorlevel 1 (echo Build nao concluido. & pause & exit /b 1)
echo Consulte os executaveis na pasta dist.
pause
