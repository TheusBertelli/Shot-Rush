@echo off
cd /d "%~dp0..\.."
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
chcp 65001 >nul
echo O banco original PCM16 48 kHz ja vem incluido. Nenhum download necessario.
echo Para desenvolvedores: python tools\audio\generate_audio_135.py (NumPy e SciPy).
echo Para personalizar: consulte importar_audio.html e registrar_audio.bat.
pause
