@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"
title Forever Ship Console
color 0E

:menu
cls
echo.
echo  ============================================================
echo                   FOREVER SHIP CONSOLE
echo  ============================================================
echo.
echo   Phone:  https://forever-armory-live-auiw.vercel.app
echo   GitHub: live -^> forever-armory-live  (branch main)
echo.
echo  ------------------------------------------------------------
git status -sb
echo  ------------------------------------------------------------
echo.
echo           Do these in order when you want to ship:
echo.
echo      [1] COMMIT     stage everything + save a commit
echo      [2] PUSH       send commit to GitHub  (auto-deploys)
echo      [3] DEPLOY     force Vercel production deploy now
echo.
echo      [4] ALL IN ONE     1 then 2 then 3
echo      [5] EXIT
echo.
echo  ------------------------------------------------------------
echo.
set "CHOICE="
set /p "CHOICE=  Type number then Enter: "

if "%CHOICE%"=="1" goto commit
if "%CHOICE%"=="2" goto push
if "%CHOICE%"=="3" goto deploy
if "%CHOICE%"=="4" goto all
if "%CHOICE%"=="5" exit /b 0
echo.
echo  Invalid choice.
timeout /t 1 /nobreak >nul
goto menu

:commit
echo.
echo  ========== [1] COMMIT ==========
echo.
git status -sb
echo.
set "MSG="
set /p "MSG=  Commit message (required): "
if "!MSG!"=="" (
  echo  No message — commit cancelled.
  pause
  goto menu
)
git add -A
git status --short | findstr /R "\.env$" >nul 2>&1
if not errorlevel 1 (
  echo.
  echo  WARNING: a .env file appears staged. Aborting for safety.
  git restore --staged .env 2>nul
  pause
  goto menu
)
git commit -m "!MSG!"
if errorlevel 1 (
  echo.
  echo  Commit failed ^(nothing to commit, or hook error^).
  pause
  goto menu
)
echo.
echo  Commit saved.
pause
goto menu

:push
echo.
echo  ========== [2] PUSH ==========
echo.
git push live HEAD:main
if errorlevel 1 (
  echo.
  echo  Push failed.
  pause
  goto menu
)
echo.
echo  Pushed to GitHub. Vercel should start building.
echo  Phone: https://forever-armory-live-auiw.vercel.app
pause
goto menu

:deploy
echo.
echo  ========== [3] DEPLOY ==========
echo.
call npx vercel --prod --yes
if errorlevel 1 (
  echo.
  echo  Deploy failed.
  pause
  goto menu
)
echo.
echo  Deploy finished.
echo  Phone: https://forever-armory-live-auiw.vercel.app
pause
goto menu

:all
echo.
echo  ========== [4] ALL IN ONE ==========
echo.
set "MSG="
set /p "MSG=  Commit message (required): "
if "!MSG!"=="" (
  echo  No message — cancelled.
  pause
  goto menu
)

echo.
echo  -- Commit --
git add -A
git commit -m "!MSG!"
if errorlevel 1 (
  echo  Commit failed. Stopping.
  pause
  goto menu
)

echo.
echo  -- Push --
git push live HEAD:main
if errorlevel 1 (
  echo  Push failed. Stopping.
  pause
  goto menu
)

echo.
echo  -- Deploy --
call npx vercel --prod --yes
if errorlevel 1 (
  echo  Deploy failed.
  pause
  goto menu
)

echo.
echo  ============================================================
echo   SHIPPED
echo   https://forever-armory-live-auiw.vercel.app
echo  ============================================================
pause
goto menu
