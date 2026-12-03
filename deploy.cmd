@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

rem Forever Ship Console 2.0 - ASCII-only UI for reliable Windows encoding
chcp 65001 >nul 2>&1
title Forever Ship Console 2.0
color 0B

rem --- Project constants (preserve live target) ---
set "PROD_URL=https://forever-armory-live-auiw.vercel.app"
set "LIVE_REMOTE=live"
set "LIVE_BRANCH=main"
set "EXPECTED_LIVE_URL=https://github.com/martinkl4official-spec/forever-armory-live.git"
set "EXPECTED_VERCEL_PROJECT=forever-armory-live-auiw"
set "REPO_ROOT="
set "CUR_BRANCH="
set "CUR_SHA="
set "CUR_SHA_SHORT="
set "DRY_RUN=0"

if /I "%~1"=="--dry-run" set "DRY_RUN=1"
if /I "%~1"=="status" goto cli_status
if /I "%~1"=="check" goto cli_check
if /I "%~1"=="secrets" goto cli_secrets
if /I "%~1"=="help" goto cli_help
if /I "%~1"=="--cli" goto menu
if /I "%~1"=="cli" goto menu

rem Default: real-button WinForms console (Project Azeroth)
if "%~1"=="" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ship-console.ps1"
  exit /b %ERRORLEVEL%
)
if /I "%~1"=="--gui" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ship-console.ps1"
  exit /b %ERRORLEVEL%
)
if /I "%~1"=="gui" (
  powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ship-console.ps1"
  exit /b %ERRORLEVEL%
)

:menu
call :banner
call :load_context
call :print_context
echo.
echo   Tip: run deploy.cmd with no args for the button UI.
echo.
echo   [1] Project and Release Status
echo   [2] Commit Changes
echo   [3] Push to Live GitHub
echo   [4] Deploy to Preview
echo   [5] Deploy to Production
echo   [6] Smart Ship - All In One
echo   [7] Run Quality Checks
echo   [8] Deployment History and Rollback Information
echo   [9] Open Live Application
echo   [0] Exit
echo.
echo  ------------------------------------------------------------
set "CHOICE="
set /p "CHOICE=  Select 0-9 then Enter: "

if "%CHOICE%"=="1" goto do_status
if "%CHOICE%"=="2" goto do_commit
if "%CHOICE%"=="3" goto do_push
if "%CHOICE%"=="4" goto do_preview
if "%CHOICE%"=="5" goto do_prod
if "%CHOICE%"=="6" goto do_smart
if "%CHOICE%"=="7" goto do_quality
if "%CHOICE%"=="8" goto do_history
if "%CHOICE%"=="9" goto do_open
if "%CHOICE%"=="0" exit /b 0
call :msg FAILED "Invalid choice."
timeout /t 1 /nobreak >nul
goto menu

:do_status
call :section "PROJECT AND RELEASE STATUS"
call :verify_repo
if errorlevel 1 goto pause_menu
call :load_context
call :print_context
call :verify_live_remote
call :check_divergence
call :verify_vercel_link
call :working_tree_report
echo.
call :msg SUCCESS "Status check complete."
goto pause_menu

:do_commit
call :section "COMMIT CHANGES"
call :verify_repo
if errorlevel 1 goto pause_menu
call :commit_flow
goto pause_menu

:do_push
call :section "PUSH TO LIVE GITHUB"
call :verify_repo
if errorlevel 1 goto pause_menu
call :verify_live_remote
if errorlevel 1 goto pause_menu
call :check_divergence
if errorlevel 2 goto pause_menu
call :confirm_action "Push HEAD to %LIVE_REMOTE%/%LIVE_BRANCH% (no force)?"
if errorlevel 1 goto pause_menu
if "%DRY_RUN%"=="1" (
  call :msg SKIPPED "Dry-run: push not executed."
  goto pause_menu
)
echo.
git push %LIVE_REMOTE% HEAD:%LIVE_BRANCH%
if errorlevel 1 (
  call :msg FAILED "Push failed. Working tree was not discarded."
  goto pause_menu
)
call :msg SUCCESS "Pushed to %LIVE_REMOTE%/%LIVE_BRANCH%."
echo   Phone: %PROD_URL%
goto pause_menu

:do_preview
call :section "DEPLOY TO PREVIEW"
call :verify_repo
if errorlevel 1 goto pause_menu
call :verify_vercel_link
if errorlevel 1 goto pause_menu
call :confirm_action "Deploy a Vercel preview for the current directory?"
if errorlevel 1 goto pause_menu
if "%DRY_RUN%"=="1" (
  call :msg SKIPPED "Dry-run: preview deploy not executed."
  goto pause_menu
)
echo.
call npx --yes vercel --yes
if errorlevel 1 (
  call :msg FAILED "Preview deploy failed."
  goto pause_menu
)
call :msg SUCCESS "Preview deploy finished. Check the URL printed by Vercel."
goto pause_menu

:do_prod
call :section "DEPLOY TO PRODUCTION"
call :verify_repo
if errorlevel 1 goto pause_menu
call :verify_vercel_link
if errorlevel 1 goto pause_menu
call :avoid_redundant_prod
if errorlevel 1 (
  call :msg SKIPPED "Production already matches this revision - CLI deploy not needed."
  goto pause_menu
)
call :confirm_action "Deploy CURRENT FILES to Vercel PRODUCTION now?"
if errorlevel 1 goto pause_menu
if "%DRY_RUN%"=="1" (
  call :msg SKIPPED "Dry-run: production deploy not executed."
  goto pause_menu
)
echo.
call npx --yes vercel --prod --yes
if errorlevel 1 (
  call :msg FAILED "Production deploy failed."
  goto pause_menu
)
call :msg SUCCESS "Production deploy finished."
echo   Phone: %PROD_URL%
goto pause_menu

:do_smart
call :section "SMART SHIP - ALL IN ONE"
call :smart_ship
goto pause_menu

:do_quality
call :section "QUALITY CHECKS"
call :verify_repo
if errorlevel 1 goto pause_menu
call :run_quality_checks
goto pause_menu

:do_history
call :section "DEPLOYMENT HISTORY AND ROLLBACK"
call :verify_repo
if errorlevel 1 goto pause_menu
call :verify_vercel_link
echo.
echo   Live app:  %PROD_URL%
echo   Remote:    %LIVE_REMOTE% -^> %LIVE_BRANCH%
echo.
echo   Recent Vercel deployments (read-only):
echo  ------------------------------------------------------------
call npx --yes vercel ls "%EXPECTED_VERCEL_PROJECT%" 2>nul
if errorlevel 1 (
  call :msg WARNING "Could not list deployments via CLI. Open the Vercel dashboard instead."
) else (
  call :msg SUCCESS "Deployment list retrieved."
)
echo.
echo   Rollback information:
echo   - This console never auto-rollbacks or force-pushes.
echo   - To roll back production: Vercel Dashboard -^> Deployments -^> Promote previous.
echo   - Or: npx vercel rollback  (interactive; requires your authorization)
echo   - Git rollback is a separate, explicit decision - not performed here.
goto pause_menu

:do_open
call :section "OPEN LIVE APPLICATION"
echo   Opening %PROD_URL%
start "" "%PROD_URL%"
call :msg SUCCESS "Browser launch requested."
goto pause_menu

:pause_menu
echo.
pause
goto menu

:smart_ship
set "SMART_PUSHED=0"
set "SMART_DEPLOYED=0"

echo   [1/11] Verify repository
call :verify_repo
if errorlevel 1 exit /b 1

echo   [2/11] Branch and commit
call :load_context
call :print_context

echo   [3/11] Validate deployment target
call :verify_live_remote
if errorlevel 1 exit /b 1
call :verify_vercel_link
if errorlevel 1 exit /b 1

echo   [4/11] Sensitive file scan
call :scan_secrets working
if errorlevel 1 exit /b 1
call :msg SUCCESS "No blocked sensitive paths detected in working tree."

echo   [5/11] Working tree
call :is_clean
if errorlevel 1 (
  call :msg WARNING "Uncommitted changes detected - commit stage will run."
) else (
  call :msg SUCCESS "Working tree is clean."
)

echo   [6/11] Commit only when necessary
call :commit_flow auto
if errorlevel 1 exit /b 1

echo   [7/11] Quality checks
call :run_quality_checks
if errorlevel 1 exit /b 1

echo   [8/11] Remote compatibility
call :check_divergence
if errorlevel 2 (
  call :msg FAILED "Remote divergence requires manual resolution. Smart Ship stopped."
  exit /b 1
)

echo   [9/11] Push intended revision
call :load_context
if "%DRY_RUN%"=="1" (
  call :msg SKIPPED "Dry-run: push not executed."
) else (
  git push %LIVE_REMOTE% HEAD:%LIVE_BRANCH%
  if errorlevel 1 (
    call :msg FAILED "Push failed. Smart Ship stopped before deploy."
    exit /b 1
  )
  set "SMART_PUSHED=1"
  call :msg SUCCESS "Pushed !CUR_SHA_SHORT! to %LIVE_REMOTE%/%LIVE_BRANCH%."
)

echo   [10/11] Deploy or verify Git-triggered deployment
call :avoid_redundant_prod
if errorlevel 1 (
  call :msg SKIPPED "Production already reflects this revision - CLI prod deploy skipped."
) else if "%DRY_RUN%"=="1" (
  call :msg SKIPPED "Dry-run: production deploy not executed."
) else if "%SMART_PUSHED%"=="1" (
  call :msg WARNING "Push done. Vercel may auto-build from Git. CLI prod deploy is optional."
  call :confirm_action "Also run npx vercel --prod now to force production?"
  if errorlevel 1 (
    call :msg SKIPPED "CLI production deploy skipped - rely on Git-triggered deploy / dashboard."
  ) else (
    call npx --yes vercel --prod --yes
    if errorlevel 1 (
      call :msg FAILED "Production deploy failed after push. Check Vercel dashboard."
      exit /b 1
    )
    set "SMART_DEPLOYED=1"
    call :msg SUCCESS "Production deploy completed."
  )
) else (
  call :confirm_action "No push in this run. Deploy current files to production anyway?"
  if errorlevel 1 (
    call :msg SKIPPED "Production deploy skipped by operator."
  ) else (
    call npx --yes vercel --prod --yes
    if errorlevel 1 (
      call :msg FAILED "Production deploy failed."
      exit /b 1
    )
    set "SMART_DEPLOYED=1"
    call :msg SUCCESS "Production deploy completed."
  )
)

echo   [11/11] Release report
call :load_context
echo.
echo  ============================================================
echo   SMART SHIP COMPLETE
echo  ------------------------------------------------------------
echo   Branch:     !CUR_BRANCH!
echo   Commit:     !CUR_SHA_SHORT!  (!CUR_SHA!)
echo   Production: %PROD_URL%
echo   Pushed:     !SMART_PUSHED!
echo   CLI deploy: !SMART_DEPLOYED!
echo  ============================================================
call :msg SUCCESS "Smart Ship finished."
exit /b 0

:commit_flow
call :is_clean
if not errorlevel 1 (
  call :msg SKIPPED "Working tree already clean - nothing to commit."
  exit /b 0
)

call :msg WARNING "Changes present. Preparing commit..."
git status -sb
echo.

call :scan_secrets working
if errorlevel 1 exit /b 1

set "MSG="
if /I "%~1"=="auto" (
  set /p "MSG=  Commit message (required to continue Smart Ship): "
) else (
  set /p "MSG=  Commit message (required): "
)
if "!MSG!"=="" (
  call :msg FAILED "No commit message - commit cancelled. Changes left untouched."
  exit /b 1
)

if "%DRY_RUN%"=="1" (
  call :msg SKIPPED "Dry-run: would commit with message: !MSG!"
  exit /b 0
)

git add -A
if errorlevel 1 (
  call :msg FAILED "git add failed."
  exit /b 1
)

call :scan_secrets staged
if errorlevel 1 (
  call :msg FAILED "Sensitive paths were staged - unstaging all and aborting commit."
  git reset HEAD >nul 2>&1
  exit /b 1
)

git commit --trailer "Co-authored-by: Cursor <cursoragent@cursor.com>" -m "!MSG!"
if errorlevel 1 (
  call :msg FAILED "Commit failed (hook error or git rejected the commit). Changes remain in the working tree."
  exit /b 1
)

call :load_context
call :msg SUCCESS "Commit saved as !CUR_SHA_SHORT!."
exit /b 0

:run_quality_checks
echo.
echo   -- Typecheck --
call npx --yes tsc --noEmit
if errorlevel 1 (
  call :msg FAILED "Typecheck failed."
  exit /b 1
)
call :msg SUCCESS "Typecheck passed."

echo.
echo   -- Tests --
call npx --yes vitest run
if errorlevel 1 (
  call :msg FAILED "Tests failed."
  exit /b 1
)
call :msg SUCCESS "Tests passed."

echo.
echo   -- Production build --
call npx --yes vite build
if errorlevel 1 (
  call :msg FAILED "Build failed."
  exit /b 1
)
call :msg SUCCESS "Build passed."
call :msg SUCCESS "All quality checks passed."
exit /b 0

:verify_repo
for /f "delims=" %%R in ('git rev-parse --show-toplevel 2^>nul') do set "REPO_ROOT=%%R"
if not defined REPO_ROOT (
  call :msg FAILED "Not inside a Git repository."
  exit /b 1
)
for %%I in ("%CD%") do set "HERE=%%~fI"
for %%I in ("!REPO_ROOT!") do set "ROOT=%%~fI"
if /I not "!HERE!"=="!ROOT!" (
  call :msg WARNING "Console launched from a subdirectory. Using repo root: !ROOT!"
  cd /d "!ROOT!"
)
call :msg SUCCESS "Git repository root verified."
exit /b 0

:load_context
set "CUR_BRANCH="
set "CUR_SHA="
set "CUR_SHA_SHORT="
for /f "delims=" %%B in ('git branch --show-current 2^>nul') do set "CUR_BRANCH=%%B"
for /f "delims=" %%S in ('git rev-parse HEAD 2^>nul') do set "CUR_SHA=%%S"
for /f "delims=" %%S in ('git rev-parse --short HEAD 2^>nul') do set "CUR_SHA_SHORT=%%S"
if not defined CUR_BRANCH set "CUR_BRANCH=(detached)"
if not defined CUR_SHA_SHORT set "CUR_SHA_SHORT=unknown"
exit /b 0

:print_context
echo   Repo:    !REPO_ROOT!
echo   Branch:  !CUR_BRANCH!
echo   Commit:  !CUR_SHA_SHORT!  (!CUR_SHA!)
echo   Phone:   %PROD_URL%
echo   GitHub:  %LIVE_REMOTE% -^> %EXPECTED_LIVE_URL%  (%LIVE_BRANCH%)
echo   Vercel:  %EXPECTED_VERCEL_PROJECT%
if "%DRY_RUN%"=="1" echo   Mode:    DRY-RUN (no push / no deploy)
exit /b 0

:verify_live_remote
git remote get-url %LIVE_REMOTE% >nul 2>&1
if errorlevel 1 (
  call :msg FAILED "Git remote '%LIVE_REMOTE%' is missing."
  exit /b 1
)
set "LIVE_URL="
for /f "delims=" %%U in ('git remote get-url %LIVE_REMOTE% 2^>nul') do set "LIVE_URL=%%U"
if /I "!LIVE_URL!"=="%EXPECTED_LIVE_URL%" (
  call :msg SUCCESS "Live remote verified: !LIVE_URL!"
  exit /b 0
)
echo !LIVE_URL! | findstr /I /C:"forever-armory-live" >nul
if errorlevel 1 (
  call :msg FAILED "Live remote URL unexpected: !LIVE_URL!"
  echo   Expected: %EXPECTED_LIVE_URL%
  exit /b 1
)
call :msg WARNING "Live remote URL differs slightly but looks correct: !LIVE_URL!"
exit /b 0

:check_divergence
git rev-parse --verify %LIVE_REMOTE%/%LIVE_BRANCH% >nul 2>&1
if errorlevel 1 (
  call :msg WARNING "Cannot see %LIVE_REMOTE%/%LIVE_BRANCH% locally yet. Attempting fetch..."
  git fetch %LIVE_REMOTE% %LIVE_BRANCH% >nul 2>&1
)
git rev-parse --verify %LIVE_REMOTE%/%LIVE_BRANCH% >nul 2>&1
if errorlevel 1 (
  call :msg WARNING "Still no remote-tracking ref. Push may create/update remote branch."
  exit /b 0
)

set "AHEAD=0"
set "BEHIND=0"
for /f "tokens=1,2" %%A in ('git rev-list --left-right --count HEAD...%LIVE_REMOTE%/%LIVE_BRANCH% 2^>nul') do (
  set "AHEAD=%%A"
  set "BEHIND=%%B"
)

if "!AHEAD!"=="0" if "!BEHIND!"=="0" (
  call :msg SUCCESS "Local HEAD matches %LIVE_REMOTE%/%LIVE_BRANCH%."
  exit /b 0
)
if not "!BEHIND!"=="0" if not "!AHEAD!"=="0" (
  call :msg FAILED "Diverged from %LIVE_REMOTE%/%LIVE_BRANCH% (ahead !AHEAD!, behind !BEHIND!). Resolve manually. Never force-push from this console."
  exit /b 2
)
if not "!BEHIND!"=="0" (
  call :msg FAILED "Local branch is behind %LIVE_REMOTE%/%LIVE_BRANCH% by !BEHIND! commit(s). Pull/rebase manually. This console will not force-push."
  exit /b 2
)
call :msg WARNING "Local is ahead of %LIVE_REMOTE%/%LIVE_BRANCH% by !AHEAD! commit(s) - push will publish them."
exit /b 0

:verify_vercel_link
if not exist ".vercel\project.json" (
  call :msg FAILED "No .vercel\project.json - link the project with: npx vercel link"
  exit /b 1
)
findstr /I /C:"%EXPECTED_VERCEL_PROJECT%" ".vercel\project.json" >nul
if errorlevel 1 (
  call :msg FAILED "Linked Vercel project is not %EXPECTED_VERCEL_PROJECT%."
  type ".vercel\project.json"
  exit /b 1
)
call :msg SUCCESS "Linked Vercel project verified: %EXPECTED_VERCEL_PROJECT%"
exit /b 0

:avoid_redundant_prod
call :load_context
set "META_FILE=%TEMP%\fa-vercel-prod-meta.txt"
del "%META_FILE%" >nul 2>&1
call npx --yes vercel ls "%EXPECTED_VERCEL_PROJECT%" --prod >"%META_FILE%" 2>&1
if errorlevel 1 (
  call :msg WARNING "Could not query production deployments - will not auto-skip."
  exit /b 0
)
findstr /I /C:"!CUR_SHA_SHORT!" "%META_FILE%" >nul 2>&1
if not errorlevel 1 (
  call :msg SUCCESS "Current short SHA appears in recent production listing."
  exit /b 1
)
findstr /I /C:"!CUR_SHA!" "%META_FILE%" >nul 2>&1
if not errorlevel 1 (
  call :msg SUCCESS "Current full SHA appears in recent production listing."
  exit /b 1
)
call :msg WARNING "No SHA match found in production listing - deploy may be needed."
exit /b 0

:working_tree_report
call :is_clean
if errorlevel 1 (
  echo.
  echo   Working tree:
  git status -sb
  call :msg WARNING "Uncommitted changes present."
) else (
  call :msg SUCCESS "Working tree clean."
)
call :warn_ignored_secrets
exit /b 0

:warn_ignored_secrets
set "IGN_HIT=0"
if exist ".env" set "IGN_HIT=1"
if exist ".env.local" set "IGN_HIT=1"
if exist ".env.production" set "IGN_HIT=1"
if exist ".env.development" set "IGN_HIT=1"
if "!IGN_HIT!"=="1" (
  call :msg WARNING "Local ignored dotenv file(s) present - protected from git add -A; never force-add them."
)
exit /b 0

:is_clean
set "PORCELAIN="
for /f "delims=" %%L in ('git status --porcelain 2^>nul') do (
  set "PORCELAIN=1"
)
if defined PORCELAIN exit /b 1
exit /b 0

:scan_secrets
set "SCAN_MODE=%~1"
if "%SCAN_MODE%"=="" set "SCAN_MODE=working"
set "HIT=0"
set "SCAN_LIST=%TEMP%\fa-ship-scan.txt"
del "%SCAN_LIST%" >nul 2>&1

if /I "%SCAN_MODE%"=="staged" (
  git diff --cached --name-only >"%SCAN_LIST%" 2>nul
) else (
  rem Only paths git add -A can stage (ignored .env stays local)
  git ls-files --others --exclude-standard >"%SCAN_LIST%" 2>nul
  git diff --name-only >>"%SCAN_LIST%" 2>nul
  git diff --cached --name-only >>"%SCAN_LIST%" 2>nul
)

for /f "usebackq delims=" %%F in ("%SCAN_LIST%") do (
  set "F=%%F"
  call :secret_match "!F!"
  if errorlevel 1 (
    set "HIT=1"
    call :msg FAILED "Blocked sensitive path: !F!"
  )
)

if "!HIT!"=="1" (
  call :msg FAILED "Secret/protection scan failed. Commit aborted. Files were not discarded."
  exit /b 1
)
exit /b 0

:secret_match
set "P=%~1"
if "%P%"=="" exit /b 0
for %%N in ("%P%") do set "BN=%%~nxN"

rem Allow documented env templates only
if /I "!BN!"==".env.example" exit /b 0
if /I "!BN!"==".env.sample" exit /b 0
if /I "!BN!"==".env.template" exit /b 0

rem Block dotenv basename (.env, .env.local, ...)
echo !BN!| findstr /I /B /C:".env" >nul
if not errorlevel 1 exit /b 1

rem Block key material by extension / name
for %%N in ("%P%") do set "EXT=%%~xN"
if /I "!EXT!"==".pem" exit /b 1
if /I "!EXT!"==".key" exit /b 1
if /I "!EXT!"==".p12" exit /b 1
if /I "!EXT!"==".pfx" exit /b 1

echo !BN!| findstr /I /C:"id_rsa" /C:"id_ed25519" /C:"credentials.json" >nul
if not errorlevel 1 exit /b 1
echo %P%| findstr /I /C:"service_role" /C:"client_secret" /C:"private_key" >nul
if not errorlevel 1 exit /b 1

echo %P%| findstr /I /C:"playwright/.auth" /C:".playwright-mcp" /C:"storageState" /C:"cookies.txt" /C:"auth-state" >nul
if not errorlevel 1 exit /b 1
if /I "!BN!"=="auth.json" exit /b 1

echo %P%| findstr /I /C:"agent-tools" >nul
if not errorlevel 1 exit /b 1

exit /b 0


:banner
cls
echo.
echo  ============================================================
echo             FOREVER SHIP CONSOLE  2.0
echo                  Project Azeroth
echo  ============================================================
echo.
exit /b 0

:section
echo.
echo  ============================================================
echo   %~1
echo  ============================================================
echo.
exit /b 0

:msg
set "LEVEL=%~1"
set "TEXT=%~2"
if /I "%LEVEL%"=="SUCCESS" echo   [SUCCESS] %TEXT%
if /I "%LEVEL%"=="SKIPPED" echo   [SKIPPED] %TEXT%
if /I "%LEVEL%"=="WARNING" echo   [WARNING] %TEXT%
if /I "%LEVEL%"=="FAILED"  echo   [FAILED]  %TEXT%
exit /b 0

:confirm_action
set "ANS="
set /p "ANS=  %~1  [y/N]: "
if /I "!ANS!"=="y" exit /b 0
if /I "!ANS!"=="yes" exit /b 0
call :msg SKIPPED "Cancelled by operator."
exit /b 1

:cli_help
echo Forever Ship Console 2.0
echo   deploy.cmd              Button UI (WinForms)
echo   deploy.cmd --gui        Button UI
echo   deploy.cmd --cli        Classic text menu
echo   deploy.cmd status       Repo / remote / vercel status
echo   deploy.cmd check        Status + secret scan (no push/deploy/commit)
echo   deploy.cmd secrets      Secret scan only
echo   deploy.cmd --dry-run    Text menu; blocks push/deploy
exit /b 0

:cli_status
call :banner
call :verify_repo
if errorlevel 1 exit /b 1
call :load_context
call :print_context
call :verify_live_remote
call :check_divergence
call :verify_vercel_link
call :working_tree_report
call :msg SUCCESS "CLI status complete."
exit /b 0

:cli_secrets
call :banner
call :verify_repo
if errorlevel 1 exit /b 1
call :scan_secrets working
if errorlevel 1 exit /b 1
call :msg SUCCESS "Secret scan clean."
exit /b 0

:cli_check
set "DRY_RUN=1"
call :banner
echo   Safe check mode: no push, no deploy, no commit.
call :verify_repo
if errorlevel 1 exit /b 1
call :load_context
call :print_context
call :verify_live_remote
if errorlevel 1 exit /b 1
call :check_divergence
call :verify_vercel_link
if errorlevel 1 exit /b 1
call :scan_secrets working
if errorlevel 1 exit /b 1
call :msg SUCCESS "Secret scan clean."
call :working_tree_report
call :is_clean
if errorlevel 1 (
  call :msg SKIPPED "Commit stage would run in Smart Ship (dirty tree)."
) else (
  call :msg SKIPPED "Commit stage would be skipped (clean tree)."
)
call :msg SUCCESS "Safe check finished without push/deploy."
exit /b 0
