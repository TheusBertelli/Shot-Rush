@echo off
rem Compatibility shortcut; implementation in scripts\windows.
call "%~dp0scripts\windows\gerar_executaveis.bat" %*
exit /b %ERRORLEVEL%
