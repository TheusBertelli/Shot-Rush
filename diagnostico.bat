@echo off
rem Compatibility shortcut; implementation in scripts\windows.
call "%~dp0scripts\windows\diagnostico.bat" %*
exit /b %ERRORLEVEL%
