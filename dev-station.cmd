@echo off
setlocal EnableExtensions
cd /d "%~dp0"
rem Forever Command Center - Project Azeroth Developer Workspace
powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "%~dp0dev-station.ps1"
exit /b %ERRORLEVEL%