@echo off
rem Compatibility shortcut; implementation in scripts\windows.
call "%~dp0scripts\windows\instalar.bat" %*
exit /b %ERRORLEVEL%
