@echo off
rem Compatibility shortcut; implementation in scripts\windows.
call "%~dp0scripts\windows\iniciar_lan.bat" %*
exit /b %ERRORLEVEL%
