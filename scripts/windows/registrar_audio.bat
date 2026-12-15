@echo off
setlocal
cd /d "%~dp0..\.."
chcp 65001 >nul
echo Validando arquivos personalizados em workspace/audio-inbox...
call scripts\windows\run-python.bat -B tools\audio\replace_audio_135.py
if errorlevel 1 goto fail
choice /M "Substituir as faixas selecionadas e guardar os originais"
if errorlevel 2 exit /b 0
call scripts\windows\run-python.bat -B tools\audio\replace_audio_135.py --apply
if errorlevel 1 goto fail
pause
exit /b 0
:fail
pause
exit /b 1
