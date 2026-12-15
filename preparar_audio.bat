@echo off
rem Compatibility shortcut; implementation in scripts\windows.
call "%~dp0scripts\windows\preparar_audio.bat" %*
exit /b %ERRORLEVEL%
