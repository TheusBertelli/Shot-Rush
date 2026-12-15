@echo off
rem Compatibility shortcut; implementation in scripts\windows.
call "%~dp0scripts\windows\iniciar_desktop.bat" %*
exit /b %ERRORLEVEL%
