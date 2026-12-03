@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title Forever Host Console
set "PORT=8080"

:menu
cls
echo.
echo  Forever Host Console
echo  --------------------
echo  URL: http://localhost:%PORT%
echo.
call :status
echo.
echo  [1] Start
echo  [2] End
echo  [3] Restart
echo  [4] Exit
echo.
set /p "CHOICE=Choose 1-4: "

if "%CHOICE%"=="1" goto start
if "%CHOICE%"=="2" goto end
if "%CHOICE%"=="3" goto restart
if "%CHOICE%"=="4" exit /b 0
goto menu

:start
call :is_running
if not errorlevel 1 (
  echo Already running on port %PORT%.
  pause >nul
  goto menu
)
echo Starting host...
start "Forever Dev Host" /min cmd /c "npm run dev"
timeout /t 2 /nobreak >nul
goto menu

:end
call :stop
echo Host stopped.
timeout /t 1 /nobreak >nul
goto menu

:restart
call :stop
timeout /t 1 /nobreak >nul
echo Starting host...
start "Forever Dev Host" /min cmd /c "npm run dev"
timeout /t 2 /nobreak >nul
goto menu

:status
call :is_running
if errorlevel 1 (
  echo  Status: STOPPED
) else (
  echo  Status: RUNNING
)
exit /b 0

:is_running
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  if not "%%P"=="0" exit /b 0
)
exit /b 1

:stop
for /f "tokens=5" %%P in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  if not "%%P"=="0" (
    echo Stopping PID %%P ...
    taskkill /PID %%P /T /F >nul 2>&1
  )
)
exit /b 0
