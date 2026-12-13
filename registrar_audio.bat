@echo off
cd /d "%~dp0"
echo Validando arquivos personalizados em audio_inbox...
python tools\replace_audio_135.py
if errorlevel 1 goto end
choice /M "Substituir as faixas selecionadas e guardar os originais"
if errorlevel 2 goto end
python tools\replace_audio_135.py --apply
:end
pause
