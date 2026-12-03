# Forever Ship Console 2.0 — WinForms button UI (Project Azeroth)
# Safety rules match deploy.cmd: no force-push, secret scan, confirm before ship.

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()

$Script:Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Script:Root

$Script:ProdUrl = 'https://forever-armory-live-auiw.vercel.app'
$Script:LiveRemote = 'live'
$Script:LiveBranch = 'main'
$Script:ExpectedLiveUrl = 'https://github.com/martinkl4official-spec/forever-armory-live.git'
$Script:ExpectedVercel = 'forever-armory-live-auiw'
$Script:Busy = $false

# --- Theme ---
$C = @{
  Bg       = [System.Drawing.Color]::FromArgb(14, 18, 24)
  Panel    = [System.Drawing.Color]::FromArgb(22, 28, 36)
  Raised   = [System.Drawing.Color]::FromArgb(32, 40, 52)
  Gold     = [System.Drawing.Color]::FromArgb(212, 175, 95)
  GoldDim  = [System.Drawing.Color]::FromArgb(160, 130, 70)
  Text     = [System.Drawing.Color]::FromArgb(236, 228, 210)
  Muted    = [System.Drawing.Color]::FromArgb(150, 160, 170)
  Ok       = [System.Drawing.Color]::FromArgb(110, 190, 140)
  Warn     = [System.Drawing.Color]::FromArgb(220, 170, 70)
  Fail     = [System.Drawing.Color]::FromArgb(220, 90, 80)
  Accent   = [System.Drawing.Color]::FromArgb(90, 170, 190)
  Border   = [System.Drawing.Color]::FromArgb(70, 80, 95)
}

function Write-Log {
  param(
    [ValidateSet('SUCCESS', 'SKIPPED', 'WARNING', 'FAILED', 'INFO')]
    [string]$Level,
    [string]$Message
  )
  if ($null -eq $Script:LogBox -or $Script:LogBox.IsDisposed) { return }
  $color = switch ($Level) {
    'SUCCESS' { $C.Ok }
    'SKIPPED' { $C.Muted }
    'WARNING' { $C.Warn }
    'FAILED'  { $C.Fail }
    default   { $C.Text }
  }
  $line = "[{0}] {1}" -f $Level, $Message
  $Script:LogBox.SelectionStart = $Script:LogBox.TextLength
  $Script:LogBox.SelectionLength = 0
  $Script:LogBox.SelectionColor = $color
  $Script:LogBox.AppendText($(if ($Script:LogBox.TextLength -gt 0) { "`r`n" } else { '' }) + $line)
  $Script:LogBox.SelectionColor = $C.Text
  $Script:LogBox.ScrollToCaret()
  [System.Windows.Forms.Application]::DoEvents()
}

function Write-Info([string]$Message) { Write-Log INFO $Message }

function Confirm-Ship([string]$Prompt) {
  $r = [System.Windows.Forms.MessageBox]::Show(
    $Prompt,
    'Forever Ship Console',
    [System.Windows.Forms.MessageBoxButtons]::YesNo,
    [System.Windows.Forms.MessageBoxIcon]::Question,
    [System.Windows.Forms.MessageBoxDefaultButton]::Button2
  )
  return ($r -eq [System.Windows.Forms.DialogResult]::Yes)
}

function Get-RepoContext {
  $top = (git rev-parse --show-toplevel 2>$null | Select-Object -First 1)
  if (-not $top) { throw 'Not inside a Git repository.' }
  Set-Location $top
  $Script:Root = $top
  $branch = (git branch --show-current 2>$null | Select-Object -First 1)
  if (-not $branch) { $branch = '(detached)' }
  $sha = (git rev-parse HEAD 2>$null | Select-Object -First 1)
  $short = (git rev-parse --short HEAD 2>$null | Select-Object -First 1)
  [pscustomobject]@{
    Root   = $top
    Branch = $branch
    Sha    = $sha
    Short  = $short
  }
}

function Update-Header {
  try {
    $ctx = Get-RepoContext
    $dirty = @((git status --porcelain 2>$null))
    $tree = if ($dirty.Count -gt 0) { "DIRTY ($($dirty.Count))" } else { 'CLEAN' }
    $Script:LblBranch.Text = "Branch  $($ctx.Branch)"
    $Script:LblCommit.Text = "Commit  $($ctx.Short)"
    $Script:LblTree.Text = "Tree    $tree"
    $Script:LblRemote.Text = "Remote  $($Script:LiveRemote)/$($Script:LiveBranch)"
  } catch {
    $Script:LblBranch.Text = 'Branch  —'
    $Script:LblCommit.Text = 'Commit  —'
    $Script:LblTree.Text = 'Tree    —'
  }
}

function Test-SecretPath([string]$Path) {
  if ([string]::IsNullOrWhiteSpace($Path)) { return $false }
  $bn = [System.IO.Path]::GetFileName($Path)
  if ($bn -match '^(?i)\.env\.(example|sample|template)$') { return $false }
  if ($bn -match '^(?i)\.env') { return $true }
  $ext = [System.IO.Path]::GetExtension($Path)
  if ($ext -match '^(?i)\.(pem|key|p12|pfx)$') { return $true }
  if ($bn -match '(?i)(id_rsa|id_ed25519|credentials\.json)') { return $true }
  if ($Path -match '(?i)(service_role|client_secret|private_key|playwright/\.auth|\.playwright-mcp|storageState|cookies\.txt|auth-state|agent-tools)') { return $true }
  if ($bn -ieq 'auth.json') { return $true }
  return $false
}

function Invoke-SecretScan([ValidateSet('working', 'staged')][string]$Mode) {
  $files = @()
  if ($Mode -eq 'staged') {
    $files = @(git diff --cached --name-only 2>$null)
  } else {
    $files = @(git ls-files --others --exclude-standard 2>$null) +
             @(git diff --name-only 2>$null) +
             @(git diff --cached --name-only 2>$null)
  }
  $hits = @($files | Where-Object { Test-SecretPath $_ } | Select-Object -Unique)
  foreach ($h in $hits) { Write-Log FAILED "Blocked sensitive path: $h" }
  if ($hits.Count -gt 0) {
    Write-Log FAILED 'Secret/protection scan failed. Files were not discarded.'
    return $false
  }
  return $true
}

function Assert-LiveRemote {
  $url = (git remote get-url $Script:LiveRemote 2>$null | Select-Object -First 1)
  if (-not $url) {
    Write-Log FAILED "Git remote '$($Script:LiveRemote)' is missing."
    return $false
  }
  if ($url -ieq $Script:ExpectedLiveUrl -or $url -match 'forever-armory-live') {
    Write-Log SUCCESS "Live remote verified: $url"
    return $true
  }
  Write-Log FAILED "Live remote URL unexpected: $url"
  return $false
}

function Assert-VercelLink {
  $pj = Join-Path $Script:Root '.vercel\project.json'
  if (-not (Test-Path $pj)) {
    Write-Log FAILED 'No .vercel\project.json — run: npx vercel link'
    return $false
  }
  $raw = Get-Content $pj -Raw
  if ($raw -notmatch [regex]::Escape($Script:ExpectedVercel)) {
    Write-Log FAILED "Linked Vercel project is not $($Script:ExpectedVercel)."
    return $false
  }
  Write-Log SUCCESS "Linked Vercel project verified: $($Script:ExpectedVercel)"
  return $true
}

function Get-Divergence {
  git rev-parse --verify "$($Script:LiveRemote)/$($Script:LiveBranch)" 2>$null | Out-Null
  if ($LASTEXITCODE -ne 0) {
    git fetch $Script:LiveRemote $Script:LiveBranch 2>$null | Out-Null
  }
  git rev-parse --verify "$($Script:LiveRemote)/$($Script:LiveBranch)" 2>$null | Out-Null
  if ($LASTEXITCODE -ne 0) {
    Write-Log WARNING 'No remote-tracking ref yet. Push may create/update remote branch.'
    return 'ok'
  }
  $counts = (git rev-list --left-right --count "HEAD...$($Script:LiveRemote)/$($Script:LiveBranch)" 2>$null | Select-Object -First 1)
  if (-not $counts) { return 'ok' }
  $parts = $counts -split '\s+'
  $ahead = [int]$parts[0]
  $behind = [int]$parts[1]
  if ($ahead -eq 0 -and $behind -eq 0) {
    Write-Log SUCCESS "Local HEAD matches $($Script:LiveRemote)/$($Script:LiveBranch)."
    return 'ok'
  }
  if ($behind -gt 0 -and $ahead -gt 0) {
    Write-Log FAILED "Diverged (ahead $ahead, behind $behind). Resolve manually. Never force-push."
    return 'stop'
  }
  if ($behind -gt 0) {
    Write-Log FAILED "Behind by $behind commit(s). Pull/rebase manually. Never force-push."
    return 'stop'
  }
  Write-Log WARNING "Ahead by $ahead commit(s) — push will publish them."
  return 'ahead'
}

function Test-RedundantProd {
  $ctx = Get-RepoContext
  $meta = & npx --yes vercel ls $Script:ExpectedVercel --prod 2>&1 | Out-String
  if ($LASTEXITCODE -ne 0) {
    Write-Log WARNING 'Could not query production deployments — will not auto-skip.'
    return $false
  }
  if ($meta -match [regex]::Escape($ctx.Short) -or $meta -match [regex]::Escape($ctx.Sha)) {
    Write-Log SUCCESS 'Current SHA appears in recent production listing.'
    return $true
  }
  Write-Log WARNING 'No SHA match in production listing — deploy may be needed.'
  return $false
}

function Invoke-Quality {
  Write-Info '-- Typecheck --'
  & npx --yes tsc --noEmit
  if ($LASTEXITCODE -ne 0) { Write-Log FAILED 'Typecheck failed.'; return $false }
  Write-Log SUCCESS 'Typecheck passed.'

  Write-Info '-- Tests --'
  & npx --yes vitest run
  if ($LASTEXITCODE -ne 0) { Write-Log FAILED 'Tests failed.'; return $false }
  Write-Log SUCCESS 'Tests passed.'

  Write-Info '-- Production build --'
  & npx --yes vite build
  if ($LASTEXITCODE -ne 0) { Write-Log FAILED 'Build failed.'; return $false }
  Write-Log SUCCESS 'Build passed.'
  Write-Log SUCCESS 'All quality checks passed.'
  return $true
}

function Invoke-Commit {
  $dirty = @((git status --porcelain 2>$null))
  if ($dirty.Count -eq 0) {
    Write-Log SKIPPED 'Working tree already clean — nothing to commit.'
    return $true
  }
  Write-Log WARNING 'Changes present. Preparing commit...'
  git status -sb | ForEach-Object { Write-Info $_ }
  if (-not (Invoke-SecretScan working)) { return $false }

  $form = New-Object System.Windows.Forms.Form
  $form.Text = 'Commit message'
  $form.StartPosition = 'CenterParent'
  $form.Size = New-Object System.Drawing.Size(480, 160)
  $form.BackColor = $C.Panel
  $form.ForeColor = $C.Text
  $form.FormBorderStyle = 'FixedDialog'
  $form.MaximizeBox = $false
  $form.MinimizeBox = $false

  $tb = New-Object System.Windows.Forms.TextBox
  $tb.Location = New-Object System.Drawing.Point(16, 20)
  $tb.Size = New-Object System.Drawing.Size(430, 28)
  $tb.BackColor = $C.Raised
  $tb.ForeColor = $C.Text
  $tb.BorderStyle = 'FixedSingle'
  $form.Controls.Add($tb)

  $ok = New-Object System.Windows.Forms.Button
  $ok.Text = 'Commit'
  $ok.Location = New-Object System.Drawing.Point(250, 70)
  $ok.Size = New-Object System.Drawing.Size(100, 32)
  $ok.BackColor = $C.Gold
  $ok.ForeColor = $C.Bg
  $ok.FlatStyle = 'Flat'
  $ok.DialogResult = [System.Windows.Forms.DialogResult]::OK
  $form.AcceptButton = $ok
  $form.Controls.Add($ok)

  $cancel = New-Object System.Windows.Forms.Button
  $cancel.Text = 'Cancel'
  $cancel.Location = New-Object System.Drawing.Point(360, 70)
  $cancel.Size = New-Object System.Drawing.Size(86, 32)
  $cancel.BackColor = $C.Raised
  $cancel.ForeColor = $C.Text
  $cancel.FlatStyle = 'Flat'
  $cancel.DialogResult = [System.Windows.Forms.DialogResult]::Cancel
  $form.CancelButton = $cancel
  $form.Controls.Add($cancel)

  if ($form.ShowDialog($Script:Form) -ne [System.Windows.Forms.DialogResult]::OK -or [string]::IsNullOrWhiteSpace($tb.Text)) {
    Write-Log FAILED 'No commit message — cancelled. Changes left untouched.'
    return $false
  }
  $msg = $tb.Text.Trim()

  git add -A
  if ($LASTEXITCODE -ne 0) { Write-Log FAILED 'git add failed.'; return $false }
  if (-not (Invoke-SecretScan staged)) {
    git reset HEAD 2>$null | Out-Null
    return $false
  }
  git commit -m $msg
  if ($LASTEXITCODE -ne 0) {
    Write-Log FAILED 'Commit failed (hook or git rejected). Changes remain.'
    return $false
  }
  $ctx = Get-RepoContext
  Write-Log SUCCESS "Commit saved as $($ctx.Short)."
  Update-Header
  return $true
}

function Set-Busy([bool]$On) {
  $Script:Busy = $On
  foreach ($b in $Script:ActionButtons) { $b.Enabled = -not $On }
  $Script:Form.Cursor = if ($On) { [System.Windows.Forms.Cursors]::WaitCursor } else { [System.Windows.Forms.Cursors]::Default }
  [System.Windows.Forms.Application]::DoEvents()
}

function Start-Action([string]$Title, [scriptblock]$Work) {
  if ($Script:Busy) { return }
  Set-Busy $true
  try {
    $Script:LogBox.Clear()
    Write-Info "=== $Title ==="
    & $Work
  } catch {
    Write-Log FAILED $_.Exception.Message
  } finally {
    Update-Header
    Set-Busy $false
  }
}

# --- Actions ---
$ActStatus = {
  $null = Get-RepoContext
  Write-Log SUCCESS 'Git repository root verified.'
  $ctx = Get-RepoContext
  Write-Info "Repo    $($ctx.Root)"
  Write-Info "Branch  $($ctx.Branch)"
  Write-Info "Commit  $($ctx.Short)  ($($ctx.Sha))"
  Write-Info "Phone   $($Script:ProdUrl)"
  if (-not (Assert-LiveRemote)) { return }
  $null = Get-Divergence
  if (-not (Assert-VercelLink)) { return }
  $dirty = @((git status --porcelain 2>$null))
  if ($dirty.Count -gt 0) {
    git status -sb | ForEach-Object { Write-Info $_ }
    Write-Log WARNING 'Uncommitted changes present.'
  } else {
    Write-Log SUCCESS 'Working tree clean.'
  }
  if ((Test-Path '.env') -or (Test-Path '.env.local')) {
    Write-Log WARNING 'Local ignored dotenv file(s) present — protected from git add -A.'
  }
  Write-Log SUCCESS 'Status check complete.'
}

$ActCommit = {
  $null = Get-RepoContext
  if (-not (Invoke-Commit)) { return }
}

$ActPush = {
  $null = Get-RepoContext
  if (-not (Assert-LiveRemote)) { return }
  if ((Get-Divergence) -eq 'stop') { return }
  if (-not (Confirm-Ship "Push HEAD to $($Script:LiveRemote)/$($Script:LiveBranch)? (never force-push)")) {
    Write-Log SKIPPED 'Cancelled by operator.'
    return
  }
  git push $Script:LiveRemote "HEAD:$($Script:LiveBranch)"
  if ($LASTEXITCODE -ne 0) {
    Write-Log FAILED 'Push failed. Working tree was not discarded.'
    return
  }
  Write-Log SUCCESS "Pushed to $($Script:LiveRemote)/$($Script:LiveBranch)."
  Write-Info "Phone: $($Script:ProdUrl)"
}

$ActPreview = {
  $null = Get-RepoContext
  if (-not (Assert-VercelLink)) { return }
  if (-not (Confirm-Ship 'Deploy a Vercel preview for the current directory?')) {
    Write-Log SKIPPED 'Cancelled by operator.'
    return
  }
  & npx --yes vercel --yes
  if ($LASTEXITCODE -ne 0) { Write-Log FAILED 'Preview deploy failed.'; return }
  Write-Log SUCCESS 'Preview deploy finished. Check the URL printed by Vercel above.'
}

$ActProd = {
  $null = Get-RepoContext
  if (-not (Assert-VercelLink)) { return }
  if (Test-RedundantProd) {
    Write-Log SKIPPED 'Production already matches this revision — CLI deploy not needed.'
    return
  }
  if (-not (Confirm-Ship 'Deploy CURRENT FILES to Vercel PRODUCTION now?')) {
    Write-Log SKIPPED 'Cancelled by operator.'
    return
  }
  & npx --yes vercel --prod --yes
  if ($LASTEXITCODE -ne 0) { Write-Log FAILED 'Production deploy failed.'; return }
  Write-Log SUCCESS 'Production deploy finished.'
  Write-Info "Phone: $($Script:ProdUrl)"
}

$ActSmart = {
  $null = Get-RepoContext
  Write-Info '[1/11] Verify repository'
  Write-Log SUCCESS 'Git repository root verified.'
  Write-Info '[2/11] Branch and commit'
  $ctx = Get-RepoContext
  Write-Info "$($ctx.Branch) @ $($ctx.Short)"
  Write-Info '[3/11] Validate deployment target'
  if (-not (Assert-LiveRemote)) { return }
  if (-not (Assert-VercelLink)) { return }
  Write-Info '[4/11] Sensitive file scan'
  if (-not (Invoke-SecretScan working)) { return }
  Write-Log SUCCESS 'No blocked sensitive paths detected.'
  Write-Info '[5/11] Working tree'
  $dirty = @((git status --porcelain 2>$null))
  if ($dirty.Count -gt 0) { Write-Log WARNING 'Uncommitted changes — commit stage will run.' }
  else { Write-Log SUCCESS 'Working tree is clean.' }
  Write-Info '[6/11] Commit only when necessary'
  if (-not (Invoke-Commit)) { return }
  Write-Info '[7/11] Quality checks'
  if (-not (Invoke-Quality)) { return }
  Write-Info '[8/11] Remote compatibility'
  if ((Get-Divergence) -eq 'stop') { return }
  Write-Info '[9/11] Push intended revision'
  if (-not (Confirm-Ship "Push to $($Script:LiveRemote)/$($Script:LiveBranch)?")) {
    Write-Log SKIPPED 'Push cancelled — Smart Ship stopped before deploy.'
    return
  }
  git push $Script:LiveRemote "HEAD:$($Script:LiveBranch)"
  if ($LASTEXITCODE -ne 0) { Write-Log FAILED 'Push failed.'; return }
  $pushed = $true
  Write-Log SUCCESS 'Push complete.'
  Write-Info '[10/11] Deploy or verify'
  if (Test-RedundantProd) {
    Write-Log SKIPPED 'Production already reflects this revision — CLI deploy skipped.'
  } elseif ($pushed) {
    Write-Log WARNING 'Push done. Vercel may auto-build from Git. CLI prod is optional.'
    if (Confirm-Ship 'Also run npx vercel --prod now?') {
      & npx --yes vercel --prod --yes
      if ($LASTEXITCODE -ne 0) { Write-Log FAILED 'Production deploy failed.'; return }
      Write-Log SUCCESS 'Production deploy completed.'
    } else {
      Write-Log SKIPPED 'CLI production deploy skipped — rely on Git-triggered deploy.'
    }
  }
  Write-Info '[11/11] Release report'
  $ctx = Get-RepoContext
  Write-Log SUCCESS "Smart Ship finished — $($ctx.Short)"
  Write-Info "Production: $($Script:ProdUrl)"
}

$ActQuality = {
  $null = Get-RepoContext
  if (-not (Invoke-Quality)) { return }
}

$ActHistory = {
  $null = Get-RepoContext
  $null = Assert-VercelLink
  Write-Info "Live app: $($Script:ProdUrl)"
  Write-Info 'Recent Vercel deployments (read-only):'
  & npx --yes vercel ls $Script:ExpectedVercel 2>&1 | ForEach-Object { Write-Info "$_" }
  Write-Info 'Rollback: Vercel Dashboard → Deployments → Promote previous.'
  Write-Info 'This console never auto-rollbacks or force-pushes.'
  Write-Log SUCCESS 'History view complete.'
}

$ActOpen = {
  Start-Process $Script:ProdUrl
  Write-Log SUCCESS "Opened $($Script:ProdUrl)"
}

# --- Build UI ---
$Form = New-Object System.Windows.Forms.Form
$Script:Form = $Form
$Form.Text = 'Forever Ship Console 2.0'
$Form.StartPosition = 'CenterScreen'
$Form.Size = New-Object System.Drawing.Size(920, 640)
$Form.MinimumSize = New-Object System.Drawing.Size(820, 560)
$Form.BackColor = $C.Bg
$Form.ForeColor = $C.Text
$Form.Font = New-Object System.Drawing.Font('Segoe UI', 9.5)

$header = New-Object System.Windows.Forms.Panel
$header.Dock = 'Top'
$header.Height = 108
$header.BackColor = $C.Panel
$Form.Controls.Add($header)

$title = New-Object System.Windows.Forms.Label
$title.Text = 'FOREVER SHIP CONSOLE  2.0'
$title.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 16)
$title.ForeColor = $C.Gold
$title.Location = New-Object System.Drawing.Point(20, 14)
$title.AutoSize = $true
$header.Controls.Add($title)

$sub = New-Object System.Windows.Forms.Label
$sub.Text = 'Project Azeroth  ·  live GitHub  ·  Vercel production'
$sub.ForeColor = $C.Muted
$sub.Location = New-Object System.Drawing.Point(22, 46)
$sub.AutoSize = $true
$header.Controls.Add($sub)

$Script:LblBranch = New-Object System.Windows.Forms.Label
$Script:LblCommit = New-Object System.Windows.Forms.Label
$Script:LblTree = New-Object System.Windows.Forms.Label
$Script:LblRemote = New-Object System.Windows.Forms.Label
$y = 70
foreach ($lbl in @($Script:LblBranch, $Script:LblCommit, $Script:LblTree, $Script:LblRemote)) {
  $lbl.ForeColor = $C.Text
  $lbl.Font = New-Object System.Drawing.Font('Consolas', 9)
  $lbl.AutoSize = $true
}
$Script:LblBranch.Location = New-Object System.Drawing.Point(22, $y)
$Script:LblCommit.Location = New-Object System.Drawing.Point(280, $y)
$Script:LblTree.Location = New-Object System.Drawing.Point(470, $y)
$Script:LblRemote.Location = New-Object System.Drawing.Point(640, $y)
$header.Controls.AddRange(@($Script:LblBranch, $Script:LblCommit, $Script:LblTree, $Script:LblRemote))

$left = New-Object System.Windows.Forms.Panel
$left.Dock = 'Left'
$left.Width = 280
$left.BackColor = $C.Bg
$left.Padding = New-Object System.Windows.Forms.Padding(16)
$Form.Controls.Add($left)

$btnDefs = @(
  @{ Text = '1  Project Status'; Act = $ActStatus; Primary = $false }
  @{ Text = '2  Commit Changes'; Act = $ActCommit; Primary = $false }
  @{ Text = '3  Push to Live GitHub'; Act = $ActPush; Primary = $false }
  @{ Text = '4  Deploy Preview'; Act = $ActPreview; Primary = $false }
  @{ Text = '5  Deploy Production'; Act = $ActProd; Primary = $false }
  @{ Text = '6  Smart Ship'; Act = $ActSmart; Primary = $true }
  @{ Text = '7  Quality Checks'; Act = $ActQuality; Primary = $false }
  @{ Text = '8  History / Rollback Info'; Act = $ActHistory; Primary = $false }
  @{ Text = '9  Open Live App'; Act = $ActOpen; Primary = $false }
)

$Script:ActionButtons = @()
$Script:ActionMap = @{}
$top = 16
$idx = 0
foreach ($d in $btnDefs) {
  $b = New-Object System.Windows.Forms.Button
  $b.Text = $d.Text
  $b.Width = 248
  $b.Height = 40
  $b.Location = New-Object System.Drawing.Point(16, $top)
  $b.FlatStyle = 'Flat'
  $b.FlatAppearance.BorderSize = 1
  $b.FlatAppearance.BorderColor = $C.Border
  $b.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 9.5)
  $b.TextAlign = 'MiddleLeft'
  $b.Padding = New-Object System.Windows.Forms.Padding(10, 0, 0, 0)
  $b.Cursor = [System.Windows.Forms.Cursors]::Hand
  $b.Tag = $idx
  if ($d.Primary) {
    $b.BackColor = $C.Gold
    $b.ForeColor = $C.Bg
    $b.FlatAppearance.BorderColor = $C.GoldDim
  } else {
    $b.BackColor = $C.Raised
    $b.ForeColor = $C.Text
  }
  $Script:ActionMap[$idx] = @{ Title = $d.Text; Act = $d.Act }
  $b.Add_Click({
    param($sender, $e)
    $key = [int]$sender.Tag
    $entry = $Script:ActionMap[$key]
    Start-Action $entry.Title $entry.Act
  })
  $left.Controls.Add($b)
  $Script:ActionButtons += $b
  $top += 46
  $idx++
}

$exitBtn = New-Object System.Windows.Forms.Button
$exitBtn.Text = '0  Exit'
$exitBtn.Width = 248
$exitBtn.Height = 36
$exitBtn.Location = New-Object System.Drawing.Point(16, ($top + 8))
$exitBtn.FlatStyle = 'Flat'
$exitBtn.BackColor = $C.Panel
$exitBtn.ForeColor = $C.Muted
$exitBtn.FlatAppearance.BorderColor = $C.Border
$exitBtn.Add_Click({ $Form.Close() })
$left.Controls.Add($exitBtn)

$logPanel = New-Object System.Windows.Forms.Panel
$logPanel.Dock = 'Fill'
$logPanel.BackColor = $C.Bg
$logPanel.Padding = New-Object System.Windows.Forms.Padding(12, 12, 16, 16)
$Form.Controls.Add($logPanel)
$logPanel.BringToFront()
$left.BringToFront()
$header.BringToFront()

$logLabel = New-Object System.Windows.Forms.Label
$logLabel.Text = 'CONSOLE OUTPUT'
$logLabel.ForeColor = $C.GoldDim
$logLabel.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 8.5)
$logLabel.Dock = 'Top'
$logLabel.Height = 22
$logPanel.Controls.Add($logLabel)

$Script:LogBox = New-Object System.Windows.Forms.RichTextBox
$Script:LogBox.Dock = 'Fill'
$Script:LogBox.ReadOnly = $true
$Script:LogBox.BackColor = $C.Panel
$Script:LogBox.ForeColor = $C.Text
$Script:LogBox.BorderStyle = 'None'
$Script:LogBox.Font = New-Object System.Drawing.Font('Consolas', 9.5)
$Script:LogBox.DetectUrls = $true
$logPanel.Controls.Add($Script:LogBox)
$Script:LogBox.BringToFront()

$Form.Add_Shown({
  Update-Header
  Write-Log SUCCESS 'Ship Console ready. Choose an action.'
  Write-Info "Phone: $($Script:ProdUrl)"
})

[void]$Form.ShowDialog()
