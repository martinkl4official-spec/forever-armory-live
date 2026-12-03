# Forever Command Center — Project Azeroth Developer Workspace
# Reuses host.cmd / deploy.cmd / ship-console.ps1. Never auto-commits, pushes, or deploys.

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
[System.Windows.Forms.Application]::SetCompatibleTextRenderingDefault($false)

$Script:Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Script:Root

$Script:Port = 8080
$Script:LocalUrl = "http://localhost:$Script:Port"
$Script:ProdUrl = 'https://forever-armory-live-auiw.vercel.app'
$Script:ConfigDir = Join-Path $env:LOCALAPPDATA 'ForeverDevStation'
$Script:ConfigPath = Join-Path $Script:ConfigDir 'settings.json'
$Script:StatusTimer = $null
$Script:ActivePage = 'Dashboard'
$Script:NavButtons = @{}
$Script:Pages = @{}

# Ascension / Forever Armory cinematic palette
$C = @{
  Bg       = [System.Drawing.Color]::FromArgb(10, 14, 20)
  Panel    = [System.Drawing.Color]::FromArgb(16, 22, 30)
  Sidebar  = [System.Drawing.Color]::FromArgb(14, 18, 26)
  Raised   = [System.Drawing.Color]::FromArgb(24, 32, 42)
  Card     = [System.Drawing.Color]::FromArgb(22, 28, 38)
  Gold     = [System.Drawing.Color]::FromArgb(212, 175, 95)
  GoldDim  = [System.Drawing.Color]::FromArgb(168, 136, 72)
  GoldSoft = [System.Drawing.Color]::FromArgb(48, 40, 28)
  Text     = [System.Drawing.Color]::FromArgb(236, 228, 210)
  Muted    = [System.Drawing.Color]::FromArgb(140, 150, 164)
  Ok       = [System.Drawing.Color]::FromArgb(110, 190, 140)
  Warn     = [System.Drawing.Color]::FromArgb(220, 170, 70)
  Fail     = [System.Drawing.Color]::FromArgb(220, 90, 80)
  Border   = [System.Drawing.Color]::FromArgb(52, 64, 80)
  NavIdle  = [System.Drawing.Color]::FromArgb(14, 18, 26)
  NavHover = [System.Drawing.Color]::FromArgb(28, 36, 48)
  NavActive= [System.Drawing.Color]::FromArgb(36, 44, 58)
}

function Get-DefaultSettings {
  [ordered]@{
    version              = 1
    port                 = 8080
    localUrl             = "http://localhost:8080"
    prodUrl              = $Script:ProdUrl
    openCursorOnStart    = $true
    openBrowserOnStart   = $true
    startServerOnStart   = $true
    cursorPath           = ''
    links = [ordered]@{
      liveWebsite       = $Script:ProdUrl
      githubLive        = 'https://github.com/martinkl4official-spec/forever-armory-live'
      githubOrigin      = 'https://github.com/martinkl4official-spec/forever-character-atlas'
      vercelDeployments = 'https://vercel.com/dashboard'
      supabase          = 'https://supabase.com/dashboard'
      blizzardDeveloper = 'https://develop.battle.net/'
      foreverApiDocs    = 'https://wowdb.dev/forever-api'
    }
    notes = @(
      'npm run host          — Forever Host Console (dev server)',
      'deploy.cmd            — Forever Ship Console 2.0 (button UI)',
      'npm run station       — Forever Command Center',
      'npx tsc --noEmit      — typecheck',
      'npx vitest run        — tests',
      'Local app: http://localhost:8080',
      'Production: https://forever-armory-live-auiw.vercel.app'
    ) -join "`r`n"
  }
}

function Read-Settings {
  $defaults = Get-DefaultSettings
  if (-not (Test-Path $Script:ConfigPath)) { return $defaults }
  try {
    $raw = Get-Content -Path $Script:ConfigPath -Raw -Encoding UTF8
    $json = $raw | ConvertFrom-Json
    foreach ($key in @('port', 'localUrl', 'prodUrl', 'openCursorOnStart', 'openBrowserOnStart', 'startServerOnStart', 'cursorPath', 'notes')) {
      if ($null -ne $json.$key) { $defaults[$key] = $json.$key }
    }
    if ($json.links) {
      $linkTable = [ordered]@{}
      foreach ($key in $defaults.links.Keys) { $linkTable[$key] = [string]$defaults.links[$key] }
      foreach ($prop in $json.links.PSObject.Properties) {
        $linkTable[$prop.Name] = [string]$prop.Value
      }
      $defaults.links = $linkTable
    }
    $Script:Port = [int]$defaults.port
    $Script:LocalUrl = [string]$defaults.localUrl
    $Script:ProdUrl = [string]$defaults.prodUrl
    return $defaults
  } catch {
    return $defaults
  }
}

function Save-Settings($Settings) {
  if (-not (Test-Path $Script:ConfigDir)) {
    New-Item -ItemType Directory -Path $Script:ConfigDir -Force | Out-Null
  }
  $payload = [ordered]@{
    version            = 1
    port               = [int]$Settings.port
    localUrl           = [string]$Settings.localUrl
    prodUrl            = [string]$Settings.prodUrl
    openCursorOnStart  = [bool]$Settings.openCursorOnStart
    openBrowserOnStart = [bool]$Settings.openBrowserOnStart
    startServerOnStart = [bool]$Settings.startServerOnStart
    cursorPath         = [string]$Settings.cursorPath
    links              = $Settings.links
    notes              = [string]$Settings.notes
  }
  ($payload | ConvertTo-Json -Depth 6) | Set-Content -Path $Script:ConfigPath -Encoding UTF8
}

$Script:Settings = Read-Settings

function Enable-DoubleBuffer($Control) {
  try {
    $prop = $Control.GetType().GetProperty('DoubleBuffered', [System.Reflection.BindingFlags]'Instance, NonPublic')
    if ($prop) { $prop.SetValue($Control, $true, $null) }
  } catch { }
}

function Write-StationLog([string]$Level, [string]$Message) {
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
  $Script:LogBox.ScrollToCaret()
  [System.Windows.Forms.Application]::DoEvents()
}

function Add-CardBorder($Panel) {
  $Panel.Add_Paint({
      param($sender, $e)
      $rect = $sender.ClientRectangle
      $rect.Width -= 1
      $rect.Height -= 1
      $pen = New-Object System.Drawing.Pen $C.Border
      $e.Graphics.DrawRectangle($pen, $rect)
      $pen.Dispose()
    })
}

function New-UiCard([string]$CardTitle, [string]$CardHint, [System.Drawing.Point]$Location, [System.Drawing.Size]$Size) {
  $panel = New-Object System.Windows.Forms.Panel
  $panel.Location = $Location
  $panel.Size = $Size
  $panel.BackColor = $C.Card
  Enable-DoubleBuffer $panel
  Add-CardBorder $panel

  $titleLabel = New-Object System.Windows.Forms.Label
  $titleLabel.Text = $CardTitle
  $titleLabel.ForeColor = $C.Gold
  $titleLabel.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 11)
  $titleLabel.Location = New-Object System.Drawing.Point(18, 14)
  $titleLabel.AutoSize = $true
  $panel.Controls.Add($titleLabel)

  $hintLabel = New-Object System.Windows.Forms.Label
  $hintLabel.Text = $CardHint
  $hintLabel.ForeColor = $C.Muted
  $hintLabel.Font = New-Object System.Drawing.Font('Segoe UI', 8.5)
  $hintLabel.Location = New-Object System.Drawing.Point(18, 40)
  $hintLabel.AutoSize = $true
  $panel.Controls.Add($hintLabel)

  $statusDot = New-Object System.Windows.Forms.Label
  $statusDot.Text = [char]0x25CF
  $statusDot.ForeColor = $C.Muted
  $statusDot.Font = New-Object System.Drawing.Font('Segoe UI', 14)
  $statusDot.Location = New-Object System.Drawing.Point(($Size.Width - 36), 12)
  $statusDot.AutoSize = $true
  $panel.Controls.Add($statusDot)

  $bodyLabel = New-Object System.Windows.Forms.Label
  $bodyLabel.Text = '…'
  $bodyLabel.ForeColor = $C.Text
  $bodyLabel.Font = New-Object System.Drawing.Font('Consolas', 10)
  $bodyLabel.Location = New-Object System.Drawing.Point(18, 68)
  $bodyLabel.Size = New-Object System.Drawing.Size(($Size.Width - 36), ($Size.Height - 84))
  $panel.Controls.Add($bodyLabel)

  return @{ Panel = $panel; Body = $bodyLabel; Title = $titleLabel; Hint = $hintLabel; Dot = $statusDot }
}

function New-PrimaryButton([string]$Caption, [System.Drawing.Point]$Location, [System.Drawing.Size]$Size) {
  $b = New-Object System.Windows.Forms.Button
  $b.Text = $Caption
  $b.Location = $Location
  $b.Size = $Size
  $b.FlatStyle = 'Flat'
  $b.FlatAppearance.BorderSize = 0
  $b.BackColor = $C.Gold
  $b.ForeColor = $C.Bg
  $b.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 12)
  $b.Cursor = [System.Windows.Forms.Cursors]::Hand
  $b.Add_MouseEnter({ $this.BackColor = [System.Drawing.Color]::FromArgb(228, 196, 120) })
  $b.Add_MouseLeave({ $this.BackColor = $C.Gold })
  return $b
}

function New-GhostButton([string]$Caption, [System.Drawing.Point]$Location, [System.Drawing.Size]$Size) {
  $b = New-Object System.Windows.Forms.Button
  $b.Text = $Caption
  $b.Location = $Location
  $b.Size = $Size
  $b.FlatStyle = 'Flat'
  $b.FlatAppearance.BorderSize = 1
  $b.FlatAppearance.BorderColor = $C.Border
  $b.BackColor = $C.Raised
  $b.ForeColor = $C.Gold
  $b.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 9.5)
  $b.Cursor = [System.Windows.Forms.Cursors]::Hand
  $b.Add_MouseEnter({ $this.BackColor = $C.NavHover; $this.FlatAppearance.BorderColor = $C.GoldDim })
  $b.Add_MouseLeave({ $this.BackColor = $C.Raised; $this.FlatAppearance.BorderColor = $C.Border })
  return $b
}

function New-ActionButton([string]$Caption, [System.Drawing.Point]$Location, [System.Drawing.Size]$Size, [bool]$Primary = $false) {
  if ($Primary) { return (New-PrimaryButton $Caption $Location $Size) }
  $b = New-Object System.Windows.Forms.Button
  $b.Text = $Caption
  $b.Location = $Location
  $b.Size = $Size
  $b.FlatStyle = 'Flat'
  $b.FlatAppearance.BorderSize = 1
  $b.FlatAppearance.BorderColor = $C.Border
  $b.BackColor = $C.Raised
  $b.ForeColor = $C.Text
  $b.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 9.5)
  $b.Cursor = [System.Windows.Forms.Cursors]::Hand
  return $b
}

function New-PageHeading([System.Windows.Forms.Control]$Parent, [string]$Heading, [string]$Subheading) {
  $h = New-Object System.Windows.Forms.Label
  $h.Text = $Heading
  $h.ForeColor = $C.Text
  $h.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 16)
  $h.Location = New-Object System.Drawing.Point(8, 8)
  $h.AutoSize = $true
  $Parent.Controls.Add($h)

  $s = New-Object System.Windows.Forms.Label
  $s.Text = $Subheading
  $s.ForeColor = $C.Muted
  $s.Font = New-Object System.Drawing.Font('Segoe UI', 9.5)
  $s.Location = New-Object System.Drawing.Point(10, 42)
  $s.AutoSize = $true
  $Parent.Controls.Add($s)
}

function New-Kicker([System.Windows.Forms.Control]$Parent, [string]$Caption, [int]$X, [int]$Y) {
  $l = New-Object System.Windows.Forms.Label
  $l.Text = $Caption
  $l.ForeColor = $C.Gold
  $l.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 8.5)
  $l.Location = New-Object System.Drawing.Point($X, $Y)
  $l.AutoSize = $true
  $Parent.Controls.Add($l)
  return $l
}

function Find-CursorPath {
  if ($Script:Settings.cursorPath -and (Test-Path $Script:Settings.cursorPath)) {
    return $Script:Settings.cursorPath
  }
  $candidates = @(
    (Join-Path $env:LOCALAPPDATA 'Programs\cursor\Cursor.exe'),
    (Join-Path $env:LOCALAPPDATA 'Cursor\Cursor.exe'),
    (Join-Path ${env:ProgramFiles} 'Cursor\Cursor.exe')
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path $c)) { return $c }
  }
  return $null
}

function Get-ListeningPids([int]$Port) {
  $pids = @()
  $lines = netstat -ano 2>$null | Select-String -Pattern ":$Port\s+.*LISTENING"
  foreach ($line in $lines) {
    $parts = ($line.ToString() -split '\s+') | Where-Object { $_ }
    if ($parts.Count -ge 5) {
      $pidVal = 0
      if ([int]::TryParse($parts[-1], [ref]$pidVal) -and $pidVal -gt 0) {
        $pids += $pidVal
      }
    }
  }
  return @($pids | Select-Object -Unique)
}

function Test-DevServerRunning {
  return @(Get-ListeningPids -Port $Script:Port).Count -gt 0
}

function Start-DevServer {
  if (Test-DevServerRunning) {
    Write-StationLog 'SKIPPED' "Dev server already listening on port $Script:Port."
    return $true
  }
  Write-StationLog 'INFO' "Starting Forever Dev Host on port $Script:Port..."
  $cmd = "cd /d `"$Script:Root`" && npm run dev"
  Start-Process -FilePath 'cmd.exe' -ArgumentList @('/c', $cmd) -WorkingDirectory $Script:Root -WindowStyle Minimized
  $deadline = (Get-Date).AddSeconds(20)
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Milliseconds 500
    [System.Windows.Forms.Application]::DoEvents()
    if (Test-DevServerRunning) {
      Write-StationLog 'SUCCESS' "Dev server is running at $Script:LocalUrl"
      return $true
    }
  }
  Write-StationLog 'WARNING' 'Server start was requested, but port is not listening yet. It may still be booting.'
  return $false
}

function Stop-DevServer {
  $pids = @(Get-ListeningPids -Port $Script:Port)
  if ($pids.Count -eq 0) {
    Write-StationLog 'SKIPPED' "No process listening on port $Script:Port."
    return
  }
  foreach ($procId in $pids) {
    Write-StationLog 'INFO' "Stopping PID $procId (and children)..."
    Start-Process -FilePath 'taskkill.exe' -ArgumentList @('/PID', "$procId", '/T', '/F') -WindowStyle Hidden -Wait
  }
  Start-Sleep -Milliseconds 400
  if (Test-DevServerRunning) {
    Write-StationLog 'FAILED' 'Server still appears to be running.'
  } else {
    Write-StationLog 'SUCCESS' 'Dev server stopped.'
  }
}

function Open-CursorIde {
  $cursor = Find-CursorPath
  if (-not $cursor) {
    Write-StationLog 'WARNING' 'Cursor.exe not found. Set the path in Settings.'
    return
  }
  Start-Process -FilePath $cursor -ArgumentList @($Script:Root)
  Write-StationLog 'SUCCESS' "Opened project in Cursor"
}

function Open-UrlSafe([string]$Url, [string]$Label) {
  if ([string]::IsNullOrWhiteSpace($Url)) {
    Write-StationLog 'FAILED' "$Label link is empty. Edit it in Settings."
    return
  }
  try {
    Start-Process $Url | Out-Null
    Write-StationLog 'SUCCESS' "Opened $Label"
  } catch {
    Write-StationLog 'FAILED' "Could not open $Label — $($_.Exception.Message)"
  }
}

function Get-GitSnapshot {
  Push-Location $Script:Root
  try {
    $branch = (git branch --show-current 2>$null | Select-Object -First 1)
    if (-not $branch) { $branch = '(detached)' }
    $short = (git rev-parse --short HEAD 2>$null | Select-Object -First 1)
    if (-not $short) { $short = 'unknown' }
    $dirty = @((git status --porcelain 2>$null))
    $live = (git remote get-url live 2>$null | Select-Object -First 1)
    $origin = (git remote get-url origin 2>$null | Select-Object -First 1)
    $log = @(git log -3 --pretty=format:'%h  %s' 2>$null)
    return [pscustomobject]@{
      Branch     = $branch
      Short      = $short
      Dirty      = ($dirty.Count -gt 0)
      DirtyCount = $dirty.Count
      LiveRemote = $live
      Origin     = $origin
      Recent     = ($log -join "`r`n")
    }
  } finally {
    Pop-Location
  }
}

function Start-Everything {
  Write-StationLog 'INFO' '=== LAUNCH WORKSPACE ==='
  if ([bool]$Script:Settings.openCursorOnStart) { Open-CursorIde }
  else { Write-StationLog 'SKIPPED' 'Cursor open disabled in Settings.' }

  if ([bool]$Script:Settings.startServerOnStart) { Start-DevServer | Out-Null }
  else { Write-StationLog 'SKIPPED' 'Dev server start disabled in Settings.' }

  if ([bool]$Script:Settings.openBrowserOnStart) {
    Start-Sleep -Milliseconds 800
    Open-UrlSafe $Script:LocalUrl 'Local Armory'
  } else {
    Write-StationLog 'SKIPPED' 'Browser open disabled in Settings.'
  }
  Update-Dashboard
}

function Open-ShipConsole {
  $ship = Join-Path $Script:Root 'ship-console.ps1'
  $deploy = Join-Path $Script:Root 'deploy.cmd'
  if (Test-Path $ship) {
    Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $ship) -WorkingDirectory $Script:Root
    Write-StationLog 'SUCCESS' 'Opened Forever Ship Console 2.0'
    return
  }
  if (Test-Path $deploy) {
    Start-Process -FilePath $deploy -WorkingDirectory $Script:Root
    Write-StationLog 'SUCCESS' 'Opened deploy.cmd'
    return
  }
  Write-StationLog 'FAILED' 'Ship Console not found.'
}

function Open-HostConsole {
  $hostCmd = Join-Path $Script:Root 'host.cmd'
  if (Test-Path $hostCmd) {
    Start-Process -FilePath $hostCmd -WorkingDirectory $Script:Root
    Write-StationLog 'SUCCESS' 'Opened Forever Host Console'
  } else {
    Write-StationLog 'FAILED' 'host.cmd not found.'
  }
}

function Open-ProjectFolder {
  Start-Process explorer.exe -ArgumentList @($Script:Root)
  Write-StationLog 'SUCCESS' 'Opened project folder'
}

function Open-TerminalHere {
  $wt = Get-Command wt.exe -ErrorAction SilentlyContinue
  if ($wt) {
    Start-Process wt.exe -ArgumentList @('-d', $Script:Root)
  } else {
    Start-Process cmd.exe -ArgumentList @('/k', "cd /d `"$Script:Root`"")
  }
  Write-StationLog 'SUCCESS' 'Opened terminal in project root'
}

function Invoke-HealthCheck {
  Write-StationLog 'INFO' '=== HEALTH CHECK ==='
  Update-Dashboard
  $serverUp = Test-DevServerRunning
  $cursor = Find-CursorPath
  $git = Get-GitSnapshot
  $nodeOk = $null -ne (Get-Command node -ErrorAction SilentlyContinue)
  $npmOk = $null -ne (Get-Command npm -ErrorAction SilentlyContinue)
  $vercelOk = Test-Path (Join-Path $Script:Root '.vercel\project.json')
  Write-StationLog $(if ($serverUp) { 'SUCCESS' } else { 'WARNING' }) $(if ($serverUp) { "Local server UP on $Script:LocalUrl" } else { "Local server STOPPED (port $Script:Port)" })
  Write-StationLog $(if ($cursor) { 'SUCCESS' } else { 'WARNING' }) $(if ($cursor) { 'Cursor ready' } else { 'Cursor missing' })
  Write-StationLog $(if ($nodeOk -and $npmOk) { 'SUCCESS' } else { 'FAILED' }) "Node/npm: $(if ($nodeOk) {'OK'} else {'missing'}) / $(if ($npmOk) {'OK'} else {'missing'})"
  Write-StationLog $(if ($git.LiveRemote) { 'SUCCESS' } else { 'WARNING' }) "Git branch $($git.Branch) · live remote $(if ($git.LiveRemote) {'OK'} else {'missing'})"
  Write-StationLog $(if ($vercelOk) { 'SUCCESS' } else { 'WARNING' }) $(if ($vercelOk) { 'Vercel project linked' } else { 'Vercel not linked' })
  Write-StationLog 'INFO' "LOCAL  $Script:LocalUrl"
  Write-StationLog 'INFO' "LIVE   $Script:ProdUrl"
}

function Set-ActivePage([string]$PageName) {
  if (-not $Script:Pages.ContainsKey($PageName)) {
    Write-StationLog 'FAILED' "Unknown page: $PageName"
    return
  }
  $Script:ActivePage = $PageName
  foreach ($key in @($Script:Pages.Keys)) {
    $page = $Script:Pages[$key]
    $on = ($key -eq $PageName)
    $page.Visible = $on
    if ($on) {
      $page.BringToFront()
      $page.Focus()
    }
  }
  foreach ($key in @($Script:NavButtons.Keys)) {
    $btn = $Script:NavButtons[$key]
    $isActive = ($key -eq $PageName)
    $btn.BackColor = if ($isActive) { $C.NavActive } else { $C.NavIdle }
    $btn.ForeColor = if ($isActive) { $C.Gold } else { $C.Text }
    $btn.FlatAppearance.BorderColor = if ($isActive) { $C.GoldDim } else { $C.Sidebar }
  }
  Update-Dashboard
}

function Update-Dashboard {
  $git = Get-GitSnapshot
  $serverUp = Test-DevServerRunning
  $cursor = Find-CursorPath
  $vercelOk = Test-Path (Join-Path $Script:Root '.vercel\project.json')
  $nodeOk = $null -ne (Get-Command node -ErrorAction SilentlyContinue)
  $npmOk = $null -ne (Get-Command npm -ErrorAction SilentlyContinue)

  if ($Script:CardServer) {
    $Script:CardServer.Body.Text = if ($serverUp) { "RUNNING`r`n$Script:LocalUrl" } else { "STOPPED`r`nPort $Script:Port free" }
    $Script:CardServer.Body.ForeColor = if ($serverUp) { $C.Ok } else { $C.Muted }
    $Script:CardServer.Dot.ForeColor = if ($serverUp) { $C.Ok } else { $C.Muted }
  }
  if ($Script:CardGit) {
    $tree = if ($git.Dirty) { "DIRTY ($($git.DirtyCount) changes)" } else { 'CLEAN' }
    $Script:CardGit.Body.Text = "$($git.Branch)`r`n$($git.Short)  ·  $tree"
    $Script:CardGit.Body.ForeColor = if ($git.Dirty) { $C.Warn } else { $C.Text }
    $Script:CardGit.Dot.ForeColor = if ($git.Dirty) { $C.Warn } else { $C.Ok }
  }
  if ($Script:CardCursor) {
    $Script:CardCursor.Body.Text = if ($cursor) { "Ready`r`nCursor detected" } else { "Missing`r`nSet path in Settings" }
    $Script:CardCursor.Body.ForeColor = if ($cursor) { $C.Ok } else { $C.Fail }
    $Script:CardCursor.Dot.ForeColor = if ($cursor) { $C.Ok } else { $C.Fail }
  }
  if ($Script:CardEnv) {
    $Script:CardEnv.Body.Text = "$(if ($nodeOk) {'Node OK'} else {'Node missing'})`r`n$(if ($npmOk) {'npm OK'} else {'npm missing'}) · $(if ($vercelOk) {'Vercel linked'} else {'Vercel —'})"
    $Script:CardEnv.Body.ForeColor = if ($nodeOk -and $npmOk) { $C.Ok } else { $C.Fail }
    $Script:CardEnv.Dot.ForeColor = if ($nodeOk -and $npmOk) { $C.Ok } else { $C.Fail }
  }

  if ($Script:LblHeaderStatus) {
    $Script:LblHeaderStatus.Text = if ($serverUp) { 'SERVER ONLINE' } else { 'SERVER OFFLINE' }
    $Script:LblHeaderStatus.ForeColor = if ($serverUp) { $C.Ok } else { $C.Muted }
  }

  if ($Script:DevServerBody) {
    $Script:DevServerBody.Text = if ($serverUp) { "Status: RUNNING`r`nURL: $Script:LocalUrl`r`nDuplicate starts are blocked while the port is busy." } else { "Status: STOPPED`r`nPort $Script:Port is free.`r`nStart will run npm run dev safely." }
    $Script:DevServerBody.ForeColor = if ($serverUp) { $C.Ok } else { $C.Muted }
  }

  if ($Script:DeployGitBody) {
    $recent = if ($git.Recent) { $git.Recent } else { '(no recent commits)' }
    $Script:DeployGitBody.Text = "Branch: $($git.Branch)`r`nCommit: $($git.Short)`r`nTree: $(if ($git.Dirty) { "DIRTY ($($git.DirtyCount))" } else { 'CLEAN' })`r`nLive remote: $(if ($git.LiveRemote) { 'OK' } else { 'Missing' })`r`n`r`nRecent:`r`n$recent"
  }
  if ($Script:DeployEnvBody) {
    $Script:DeployEnvBody.Text = "LOCAL`r`n$Script:LocalUrl`r`n`r`nLIVE (production)`r`n$Script:ProdUrl`r`n`r`nShipping is manual via Forever Ship Console 2.0 only."
  }
}

# ===================== UI SHELL =====================
$Form = New-Object System.Windows.Forms.Form
$Form.Text = 'Forever Command Center'
$Form.StartPosition = 'CenterScreen'
$Form.Size = New-Object System.Drawing.Size(1220, 820)
$Form.MinimumSize = New-Object System.Drawing.Size(1180, 760)
$Form.BackColor = $C.Bg
$Form.ForeColor = $C.Text
$Form.Font = New-Object System.Drawing.Font('Segoe UI', 9.5)
Enable-DoubleBuffer $Form

# Body first (Dock Fill), then header (Dock Top) so Fill lays out below the header.
$body = New-Object System.Windows.Forms.Panel
$body.Dock = 'Fill'
$body.BackColor = $C.Bg
Enable-DoubleBuffer $body
$Form.Controls.Add($body)

$header = New-Object System.Windows.Forms.Panel
$header.Dock = 'Top'
$header.Height = 78
$header.BackColor = $C.Panel
Enable-DoubleBuffer $header
$Form.Controls.Add($header)
$header.Add_Paint({
    param($sender, $e)
    $pen = New-Object System.Drawing.Pen $C.Border
    $e.Graphics.DrawLine($pen, 0, ($sender.Height - 1), $sender.Width, ($sender.Height - 1))
    $pen.Dispose()
  })

$brand = New-Object System.Windows.Forms.Label
$brand.Text = 'FOREVER COMMAND CENTER'
$brand.ForeColor = $C.Gold
$brand.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 16)
$brand.Location = New-Object System.Drawing.Point(24, 14)
$brand.AutoSize = $true
$header.Controls.Add($brand)

$sub = New-Object System.Windows.Forms.Label
$sub.Text = 'Project Azeroth  ·  Developer Workspace'
$sub.ForeColor = $C.Muted
$sub.Font = New-Object System.Drawing.Font('Segoe UI', 9.5)
$sub.Location = New-Object System.Drawing.Point(26, 46)
$sub.AutoSize = $true
$header.Controls.Add($sub)

$Script:LblHeaderStatus = New-Object System.Windows.Forms.Label
$Script:LblHeaderStatus.Text = 'SERVER OFFLINE'
$Script:LblHeaderStatus.ForeColor = $C.Muted
$Script:LblHeaderStatus.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 8.5)
$Script:LblHeaderStatus.AutoSize = $true
$Script:LblHeaderStatus.Anchor = 'Top, Right'
$Script:LblHeaderStatus.Location = New-Object System.Drawing.Point(900, 30)
$header.Controls.Add($Script:LblHeaderStatus)
$header.Add_Resize({
    $Script:LblHeaderStatus.Left = [Math]::Max(200, ($header.ClientSize.Width - $Script:LblHeaderStatus.PreferredWidth - 28))
  })

$sidebar = New-Object System.Windows.Forms.Panel
$sidebar.Dock = 'Left'
$sidebar.Width = 220
$sidebar.BackColor = $C.Sidebar
Enable-DoubleBuffer $sidebar
$body.Controls.Add($sidebar)
$sidebar.Add_Paint({
    param($sender, $e)
    $pen = New-Object System.Drawing.Pen $C.Border
    $e.Graphics.DrawLine($pen, ($sender.Width - 1), 0, ($sender.Width - 1), $sender.Height)
    $pen.Dispose()
  })

$navTitle = New-Object System.Windows.Forms.Label
$navTitle.Text = 'WORKSPACE'
$navTitle.ForeColor = $C.Gold
$navTitle.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 8.5)
$navTitle.Location = New-Object System.Drawing.Point(22, 22)
$navTitle.AutoSize = $true
$sidebar.Controls.Add($navTitle)

$contentHost = New-Object System.Windows.Forms.Panel
$contentHost.Dock = 'Fill'
$contentHost.BackColor = $C.Bg
$contentHost.Padding = New-Object System.Windows.Forms.Padding(28, 20, 28, 20)
Enable-DoubleBuffer $contentHost
$body.Controls.Add($contentHost)
$contentHost.BringToFront()

function New-NavButton([string]$PageName, [string]$Caption, [int]$Top) {
  $b = New-Object System.Windows.Forms.Button
  $b.Text = $Caption
  $b.TextAlign = 'MiddleLeft'
  $b.Padding = New-Object System.Windows.Forms.Padding(16, 0, 0, 0)
  $b.Location = New-Object System.Drawing.Point(12, $Top)
  $b.Size = New-Object System.Drawing.Size(196, 42)
  $b.FlatStyle = 'Flat'
  $b.FlatAppearance.BorderSize = 1
  $b.FlatAppearance.BorderColor = $C.Sidebar
  $b.BackColor = $C.NavIdle
  $b.ForeColor = $C.Text
  $b.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 10)
  $b.Cursor = [System.Windows.Forms.Cursors]::Hand
  $b.Tag = $PageName
  # Capture page id explicitly (avoid relying only on event sender Tag)
  $target = $PageName
  $b.Add_Click({ Set-ActivePage $target }.GetNewClosure())
  $b.Add_MouseEnter({
      if ($Script:ActivePage -ne [string]$this.Tag) { $this.BackColor = $C.NavHover }
    }.GetNewClosure())
  $b.Add_MouseLeave({
      if ($Script:ActivePage -ne [string]$this.Tag) { $this.BackColor = $C.NavIdle }
    }.GetNewClosure())
  $sidebar.Controls.Add($b)
  $Script:NavButtons[$PageName] = $b
  return $b
}

New-NavButton 'Dashboard' 'Dashboard' 54 | Out-Null
New-NavButton 'Development' 'Development' 102 | Out-Null
New-NavButton 'Deployment' 'Deployment' 150 | Out-Null
New-NavButton 'QuickLinks' 'Quick Links' 198 | Out-Null
New-NavButton 'Notes' 'Notes' 246 | Out-Null
New-NavButton 'Settings' 'Settings' 294 | Out-Null

$sideHint = New-Object System.Windows.Forms.Label
$sideHint.Text = "Never auto-ships.`r`nConfirmations live in`r`nShip Console 2.0."
$sideHint.ForeColor = $C.Muted
$sideHint.Font = New-Object System.Drawing.Font('Segoe UI', 8)
$sideHint.Location = New-Object System.Drawing.Point(22, 370)
$sideHint.Size = New-Object System.Drawing.Size(176, 70)
$sidebar.Controls.Add($sideHint)

function New-ContentPage([string]$PageName) {
  $p = New-Object System.Windows.Forms.Panel
  $p.Dock = 'Fill'
  $p.BackColor = $C.Bg
  $p.Visible = $false
  $p.AutoScroll = $true
  Enable-DoubleBuffer $p
  $contentHost.Controls.Add($p)
  $Script:Pages[$PageName] = $p
  return $p
}

# ---------- DASHBOARD ----------
$pageDash = New-ContentPage 'Dashboard'
New-PageHeading $pageDash 'Dashboard' 'Environment health and one-click workspace launch'
$Script:CardServer = New-UiCard 'Local Server' 'Status monitor' (New-Object System.Drawing.Point(8, 78)) (New-Object System.Drawing.Size(430, 120))
$Script:CardGit = New-UiCard 'Git Workspace' 'Branch & changes' (New-Object System.Drawing.Point(454, 78)) (New-Object System.Drawing.Size(430, 120))
$Script:CardCursor = New-UiCard 'Cursor IDE' 'Editor readiness' (New-Object System.Drawing.Point(8, 214)) (New-Object System.Drawing.Size(430, 110))
$Script:CardEnv = New-UiCard 'Toolchain' 'Node · npm · Vercel' (New-Object System.Drawing.Point(454, 214)) (New-Object System.Drawing.Size(430, 110))
foreach ($card in @($Script:CardServer, $Script:CardGit, $Script:CardCursor, $Script:CardEnv)) {
  $pageDash.Controls.Add($card.Panel)
}

$btnLaunch = New-PrimaryButton '▶   Launch My Workspace' (New-Object System.Drawing.Point(8, 344)) (New-Object System.Drawing.Size(876, 56))
$pageDash.Controls.Add($btnLaunch)
$btnLaunch.Add_Click({ Start-Everything })

New-Kicker $pageDash 'QUICK ACCESS' 8 422 | Out-Null
$dashQuick = @(
  @{ Caption = 'Live App'; Kind = 'live'; X = 8 }
  @{ Caption = 'Vercel'; Kind = 'vercel'; X = 156 }
  @{ Caption = 'GitHub'; Kind = 'github'; X = 304 }
  @{ Caption = 'Supabase'; Kind = 'supabase'; X = 452 }
  @{ Caption = 'Ship Console'; Kind = 'ship'; X = 600 }
  @{ Caption = 'Project Files'; Kind = 'folder'; X = 748 }
)
foreach ($item in $dashQuick) {
  $qb = New-GhostButton $item.Caption (New-Object System.Drawing.Point $item.X, 448) (New-Object System.Drawing.Size(136, 52))
  $qb.Tag = [string]$item.Kind
  $pageDash.Controls.Add($qb)
  $qb.Add_Click({
      switch ([string]$this.Tag) {
        'live'     { Open-UrlSafe ([string]$Script:Settings.links.liveWebsite) 'Live Website' }
        'vercel'   { Open-UrlSafe ([string]$Script:Settings.links.vercelDeployments) 'Vercel' }
        'github'   { Open-UrlSafe ([string]$Script:Settings.links.githubLive) 'GitHub live' }
        'supabase' { Open-UrlSafe ([string]$Script:Settings.links.supabase) 'Supabase' }
        'ship'     { Open-ShipConsole }
        'folder'   { Open-ProjectFolder }
      }
    })
}

# ---------- DEVELOPMENT ----------
$pageDev = New-ContentPage 'Development'
New-PageHeading $pageDev 'Development' 'Local Forever Armory server controls — never touches production'
$devCard = New-Object System.Windows.Forms.Panel
$devCard.Location = New-Object System.Drawing.Point(8, 78)
$devCard.Size = New-Object System.Drawing.Size(876, 120)
$devCard.BackColor = $C.Card
Add-CardBorder $devCard
Enable-DoubleBuffer $devCard
$pageDev.Controls.Add($devCard)
$devCardTitle = New-Object System.Windows.Forms.Label
$devCardTitle.Text = 'Local Dev Server'
$devCardTitle.ForeColor = $C.Gold
$devCardTitle.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 11)
$devCardTitle.Location = New-Object System.Drawing.Point(18, 14)
$devCardTitle.AutoSize = $true
$devCard.Controls.Add($devCardTitle)
$Script:DevServerBody = New-Object System.Windows.Forms.Label
$Script:DevServerBody.ForeColor = $C.Muted
$Script:DevServerBody.Font = New-Object System.Drawing.Font('Consolas', 9.5)
$Script:DevServerBody.Location = New-Object System.Drawing.Point(18, 46)
$Script:DevServerBody.Size = New-Object System.Drawing.Size(840, 60)
$devCard.Controls.Add($Script:DevServerBody)

$btnStart = New-ActionButton 'Start' (New-Object System.Drawing.Point(8, 216)) (New-Object System.Drawing.Size(140, 44)) $true
$btnStop = New-ActionButton 'Stop' (New-Object System.Drawing.Point(160, 216)) (New-Object System.Drawing.Size(140, 44))
$btnRestart = New-ActionButton 'Restart' (New-Object System.Drawing.Point(312, 216)) (New-Object System.Drawing.Size(140, 44))
$btnLocal = New-ActionButton 'Local App' (New-Object System.Drawing.Point(464, 216)) (New-Object System.Drawing.Size(140, 44))
$btnHealth = New-ActionButton 'Health Check' (New-Object System.Drawing.Point(616, 216)) (New-Object System.Drawing.Size(140, 44))
$btnHost = New-ActionButton 'Host Console' (New-Object System.Drawing.Point(768, 216)) (New-Object System.Drawing.Size(116, 44))
$pageDev.Controls.AddRange(@($btnStart, $btnStop, $btnRestart, $btnLocal, $btnHealth, $btnHost))

New-Kicker $pageDev 'LOGS' 8 280 | Out-Null
$logHost = New-Object System.Windows.Forms.Panel
$logHost.Location = New-Object System.Drawing.Point(8, 304)
$logHost.Size = New-Object System.Drawing.Size(876, 280)
$logHost.BackColor = $C.Panel
Add-CardBorder $logHost
Enable-DoubleBuffer $logHost
$Script:LogBox = New-Object System.Windows.Forms.RichTextBox
$Script:LogBox.Dock = 'Fill'
$Script:LogBox.BackColor = $C.Panel
$Script:LogBox.ForeColor = $C.Text
$Script:LogBox.BorderStyle = 'None'
$Script:LogBox.ReadOnly = $true
$Script:LogBox.Font = New-Object System.Drawing.Font('Consolas', 9.5)
$Script:LogBox.DetectUrls = $false
$Script:LogBox.Margin = New-Object System.Windows.Forms.Padding(8)
$logHost.Controls.Add($Script:LogBox)
$pageDev.Controls.Add($logHost)

$btnStart.Add_Click({ Start-DevServer | Out-Null; Update-Dashboard })
$btnStop.Add_Click({ Stop-DevServer; Update-Dashboard })
$btnRestart.Add_Click({
    Write-StationLog 'INFO' '=== RESTART SERVER ==='
    Stop-DevServer
    Start-Sleep -Milliseconds 600
    Start-DevServer | Out-Null
    Update-Dashboard
  })
$btnLocal.Add_Click({ Open-UrlSafe $Script:LocalUrl 'Local Armory' })
$btnHealth.Add_Click({ Invoke-HealthCheck })
$btnHost.Add_Click({ Open-HostConsole })

# ---------- DEPLOYMENT ----------
$pageDeploy = New-ContentPage 'Deployment'
New-PageHeading $pageDeploy 'Deployment' 'Git status and shipping tools — no automatic commit, push, or deploy'
$depGit = New-Object System.Windows.Forms.Panel
$depGit.Location = New-Object System.Drawing.Point(8, 78)
$depGit.Size = New-Object System.Drawing.Size(430, 280)
$depGit.BackColor = $C.Card
Add-CardBorder $depGit
$pageDeploy.Controls.Add($depGit)
$dgTitle = New-Object System.Windows.Forms.Label
$dgTitle.Text = 'Git Status'
$dgTitle.ForeColor = $C.Gold
$dgTitle.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 11)
$dgTitle.Location = New-Object System.Drawing.Point(18, 16)
$dgTitle.AutoSize = $true
$depGit.Controls.Add($dgTitle)
$Script:DeployGitBody = New-Object System.Windows.Forms.Label
$Script:DeployGitBody.ForeColor = $C.Text
$Script:DeployGitBody.Font = New-Object System.Drawing.Font('Consolas', 9.5)
$Script:DeployGitBody.Location = New-Object System.Drawing.Point(18, 52)
$Script:DeployGitBody.Size = New-Object System.Drawing.Size(394, 210)
$depGit.Controls.Add($Script:DeployGitBody)

$depEnv = New-Object System.Windows.Forms.Panel
$depEnv.Location = New-Object System.Drawing.Point(454, 78)
$depEnv.Size = New-Object System.Drawing.Size(430, 280)
$depEnv.BackColor = $C.Card
Add-CardBorder $depEnv
$pageDeploy.Controls.Add($depEnv)
$deTitle = New-Object System.Windows.Forms.Label
$deTitle.Text = 'Environments'
$deTitle.ForeColor = $C.Gold
$deTitle.Font = New-Object System.Drawing.Font('Segoe UI Semibold', 11)
$deTitle.Location = New-Object System.Drawing.Point(18, 16)
$deTitle.AutoSize = $true
$depEnv.Controls.Add($deTitle)
$Script:DeployEnvBody = New-Object System.Windows.Forms.Label
$Script:DeployEnvBody.ForeColor = $C.Text
$Script:DeployEnvBody.Font = New-Object System.Drawing.Font('Consolas', 9.5)
$Script:DeployEnvBody.Location = New-Object System.Drawing.Point(18, 52)
$Script:DeployEnvBody.Size = New-Object System.Drawing.Size(394, 210)
$depEnv.Controls.Add($Script:DeployEnvBody)

$btnShip = New-PrimaryButton 'Open Forever Ship Console 2.0' (New-Object System.Drawing.Point(8, 380)) (New-Object System.Drawing.Size(430, 52))
$btnVercel = New-GhostButton 'Open Vercel Deployments' (New-Object System.Drawing.Point(454, 380)) (New-Object System.Drawing.Size(210, 52))
$btnLive = New-GhostButton 'Open Live Website' (New-Object System.Drawing.Point(674, 380)) (New-Object System.Drawing.Size(210, 52))
$pageDeploy.Controls.AddRange(@($btnShip, $btnVercel, $btnLive))
$btnShip.Add_Click({ Open-ShipConsole })
$btnVercel.Add_Click({ Open-UrlSafe ([string]$Script:Settings.links.vercelDeployments) 'Vercel' })
$btnLive.Add_Click({ Open-UrlSafe ([string]$Script:Settings.links.liveWebsite) 'Live Website' })

$depWarn = New-Object System.Windows.Forms.Label
$depWarn.Text = 'This station never commits, pushes, or deploys. Use Ship Console confirmations for production.'
$depWarn.ForeColor = $C.Warn
$depWarn.Font = New-Object System.Drawing.Font('Segoe UI', 9)
$depWarn.Location = New-Object System.Drawing.Point(10, 450)
$depWarn.AutoSize = $true
$pageDeploy.Controls.Add($depWarn)

# ---------- QUICK LINKS ----------
$pageLinks = New-ContentPage 'QuickLinks'
New-PageHeading $pageLinks 'Quick Links' 'One-click access to Forever Armory services and local tools'
New-Kicker $pageLinks 'LIVE SERVICES' 8 78 | Out-Null
$linkDefs = @(
  @{ Caption = 'Live Website'; Key = 'liveWebsite'; Y = 104; X = 8 }
  @{ Caption = 'Vercel Deployments'; Key = 'vercelDeployments'; Y = 104; X = 300 }
  @{ Caption = 'GitHub Repository'; Key = 'githubLive'; Y = 104; X = 592 }
  @{ Caption = 'Supabase'; Key = 'supabase'; Y = 168; X = 8 }
  @{ Caption = 'Blizzard Developer'; Key = 'blizzardDeveloper'; Y = 168; X = 300 }
  @{ Caption = 'Forever API Docs'; Key = 'foreverApiDocs'; Y = 168; X = 592 }
)
$Script:QuickMap = @{}
$qi = 0
foreach ($q in $linkDefs) {
  $lb = New-GhostButton $q.Caption (New-Object System.Drawing.Point $q.X, $q.Y) (New-Object System.Drawing.Size(276, 48))
  $lb.Tag = $qi
  $Script:QuickMap[$qi] = @{ Key = $q.Key; Label = $q.Caption }
  $lb.Add_Click({
      $entry = $Script:QuickMap[[int]$this.Tag]
      Open-UrlSafe ([string]$Script:Settings.links[$entry.Key]) $entry.Label
    })
  $pageLinks.Controls.Add($lb)
  $qi++
}

New-Kicker $pageLinks 'LOCAL WORKSPACE' 8 244 | Out-Null
$btnQFolder = New-GhostButton 'Project Folder' (New-Object System.Drawing.Point(8, 270)) (New-Object System.Drawing.Size(210, 48))
$btnQCursor = New-GhostButton 'Open in Cursor' (New-Object System.Drawing.Point(232, 270)) (New-Object System.Drawing.Size(210, 48))
$btnQShip = New-GhostButton 'Ship Console 2.0' (New-Object System.Drawing.Point(456, 270)) (New-Object System.Drawing.Size(210, 48))
$btnQTerm = New-GhostButton 'Terminal Here' (New-Object System.Drawing.Point(680, 270)) (New-Object System.Drawing.Size(204, 48))
$btnQOrigin = New-GhostButton 'GitHub (origin)' (New-Object System.Drawing.Point(8, 334)) (New-Object System.Drawing.Size(210, 48))
$btnQHost = New-GhostButton 'Host Console' (New-Object System.Drawing.Point(232, 334)) (New-Object System.Drawing.Size(210, 48))
$pageLinks.Controls.AddRange(@($btnQFolder, $btnQCursor, $btnQShip, $btnQTerm, $btnQOrigin, $btnQHost))
$btnQFolder.Add_Click({ Open-ProjectFolder })
$btnQCursor.Add_Click({ Open-CursorIde })
$btnQShip.Add_Click({ Open-ShipConsole })
$btnQTerm.Add_Click({ Open-TerminalHere })
$btnQOrigin.Add_Click({ Open-UrlSafe ([string]$Script:Settings.links.githubOrigin) 'GitHub origin' })
$btnQHost.Add_Click({ Open-HostConsole })

$qlNote = New-Object System.Windows.Forms.Label
$qlNote.Text = 'Live services open production tools. Local tools stay on this machine and never push or deploy by themselves.'
$qlNote.ForeColor = $C.Muted
$qlNote.Location = New-Object System.Drawing.Point(10, 410)
$qlNote.AutoSize = $true
$pageLinks.Controls.Add($qlNote)

# ---------- NOTES ----------
$pageNotes = New-ContentPage 'Notes'
New-PageHeading $pageNotes 'Workspace Notes' 'Commands, reminders, and tasks saved on this PC'
$notesBox = New-Object System.Windows.Forms.TextBox
$notesBox.Multiline = $true
$notesBox.ScrollBars = 'Vertical'
$notesBox.AcceptsReturn = $true
$notesBox.AcceptsTab = $true
$notesBox.Location = New-Object System.Drawing.Point(8, 78)
$notesBox.Size = New-Object System.Drawing.Size(876, 430)
$notesBox.BackColor = $C.Panel
$notesBox.ForeColor = $C.Text
$notesBox.BorderStyle = 'FixedSingle'
$notesBox.Font = New-Object System.Drawing.Font('Consolas', 10.5)
$notesBox.Text = [string]$Script:Settings.notes
$pageNotes.Controls.Add($notesBox)
$btnSaveNotes = New-PrimaryButton 'Save Notes' (New-Object System.Drawing.Point(8, 528)) (New-Object System.Drawing.Size(180, 44))
$pageNotes.Controls.Add($btnSaveNotes)
$btnSaveNotes.Add_Click({
    $Script:Settings.notes = $notesBox.Text
    Save-Settings $Script:Settings
    Write-StationLog 'SUCCESS' "Notes saved to $Script:ConfigPath"
    [System.Windows.Forms.MessageBox]::Show('Notes saved.', 'Forever Command Center', 'OK', 'Information') | Out-Null
  })

# ---------- SETTINGS ----------
$pageSettings = New-ContentPage 'Settings'
New-PageHeading $pageSettings 'Settings' 'Startup behavior, paths, and Quick Link destinations'
New-Kicker $pageSettings 'STARTUP BEHAVIOR' 8 78 | Out-Null
$chkCursor = New-Object System.Windows.Forms.CheckBox
$chkCursor.Text = 'Open Cursor on Launch My Workspace'
$chkCursor.Checked = [bool]$Script:Settings.openCursorOnStart
$chkCursor.ForeColor = $C.Text
$chkCursor.Location = New-Object System.Drawing.Point(12, 104)
$chkCursor.AutoSize = $true
$chkServer = New-Object System.Windows.Forms.CheckBox
$chkServer.Text = 'Start local dev server on Launch My Workspace'
$chkServer.Checked = [bool]$Script:Settings.startServerOnStart
$chkServer.ForeColor = $C.Text
$chkServer.Location = New-Object System.Drawing.Point(12, 134)
$chkServer.AutoSize = $true
$chkBrowser = New-Object System.Windows.Forms.CheckBox
$chkBrowser.Text = 'Open local browser on Launch My Workspace'
$chkBrowser.Checked = [bool]$Script:Settings.openBrowserOnStart
$chkBrowser.ForeColor = $C.Text
$chkBrowser.Location = New-Object System.Drawing.Point(12, 164)
$chkBrowser.AutoSize = $true
$pageSettings.Controls.AddRange(@($chkCursor, $chkServer, $chkBrowser))

New-Kicker $pageSettings 'PATHS & URLS' 8 210 | Out-Null
function New-LabeledText([System.Windows.Forms.Control]$Parent, [string]$FieldLabel, [int]$Y, [string]$Value) {
  $l = New-Object System.Windows.Forms.Label
  $l.Text = $FieldLabel
  $l.ForeColor = $C.Muted
  $l.Location = New-Object System.Drawing.Point(12, $Y)
  $l.AutoSize = $true
  $t = New-Object System.Windows.Forms.TextBox
  $t.Location = New-Object System.Drawing.Point(12, ($Y + 22))
  $t.Size = New-Object System.Drawing.Size(860, 28)
  $t.BackColor = $C.Panel
  $t.ForeColor = $C.Text
  $t.BorderStyle = 'FixedSingle'
  $t.Text = $Value
  $Parent.Controls.Add($l)
  $Parent.Controls.Add($t)
  return $t
}

$txtCursor = New-LabeledText $pageSettings 'Cursor.exe path (optional override)' 236 ([string]$Script:Settings.cursorPath)
$txtLocal = New-LabeledText $pageSettings 'Local URL' 300 ([string]$Script:Settings.localUrl)
$txtProd = New-LabeledText $pageSettings 'Production URL' 364 ([string]$Script:Settings.prodUrl)
$txtLive = New-LabeledText $pageSettings 'Live Website link' 428 ([string]$Script:Settings.links.liveWebsite)
$txtVercel = New-LabeledText $pageSettings 'Vercel Deployments link' 492 ([string]$Script:Settings.links.vercelDeployments)
$txtGhLive = New-LabeledText $pageSettings 'GitHub (live) link' 556 ([string]$Script:Settings.links.githubLive)
$txtGhOrigin = New-LabeledText $pageSettings 'GitHub (origin) link' 620 ([string]$Script:Settings.links.githubOrigin)
$txtSupabase = New-LabeledText $pageSettings 'Supabase link' 684 ([string]$Script:Settings.links.supabase)
$txtBlizzard = New-LabeledText $pageSettings 'Blizzard Developer link' 748 ([string]$Script:Settings.links.blizzardDeveloper)
$txtApiDocs = New-LabeledText $pageSettings 'Forever API Docs link' 812 ([string]$Script:Settings.links.foreverApiDocs)

$btnSaveSettings = New-PrimaryButton 'Save Settings' (New-Object System.Drawing.Point(12, 888)) (New-Object System.Drawing.Size(200, 44))
$pageSettings.Controls.Add($btnSaveSettings)
$btnSaveSettings.Add_Click({
    $Script:Settings.openCursorOnStart = $chkCursor.Checked
    $Script:Settings.startServerOnStart = $chkServer.Checked
    $Script:Settings.openBrowserOnStart = $chkBrowser.Checked
    $Script:Settings.cursorPath = $txtCursor.Text.Trim()
    $Script:Settings.localUrl = $txtLocal.Text.Trim()
    $Script:Settings.prodUrl = $txtProd.Text.Trim()
    $Script:Settings.links.liveWebsite = $txtLive.Text.Trim()
    $Script:Settings.links.vercelDeployments = $txtVercel.Text.Trim()
    $Script:Settings.links.githubLive = $txtGhLive.Text.Trim()
    $Script:Settings.links.githubOrigin = $txtGhOrigin.Text.Trim()
    $Script:Settings.links.supabase = $txtSupabase.Text.Trim()
    $Script:Settings.links.blizzardDeveloper = $txtBlizzard.Text.Trim()
    $Script:Settings.links.foreverApiDocs = $txtApiDocs.Text.Trim()
    $Script:LocalUrl = [string]$Script:Settings.localUrl
    $Script:ProdUrl = [string]$Script:Settings.prodUrl
    if ($Script:LocalUrl -match ':(\d+)') { $Script:Port = [int]$Matches[1]; $Script:Settings.port = $Script:Port }
    Save-Settings $Script:Settings
    Update-Dashboard
    Write-StationLog 'SUCCESS' 'Settings saved.'
    [System.Windows.Forms.MessageBox]::Show('Settings saved.', 'Forever Command Center', 'OK', 'Information') | Out-Null
  })

$cfgHint = New-Object System.Windows.Forms.Label
$cfgHint.Text = "Preferences file: $Script:ConfigPath"
$cfgHint.ForeColor = $C.Muted
$cfgHint.Location = New-Object System.Drawing.Point(12, 948)
$cfgHint.AutoSize = $true
$pageSettings.Controls.Add($cfgHint)

# Lifecycle
$Script:StatusTimer = New-Object System.Windows.Forms.Timer
$Script:StatusTimer.Interval = 5000
$Script:StatusTimer.Add_Tick({ Update-Dashboard })

$Form.Add_Shown({
    Set-ActivePage 'Dashboard'
    Write-StationLog 'SUCCESS' 'Forever Command Center ready.'
    Write-StationLog 'INFO' "Project: $Script:Root"
    Write-StationLog 'INFO' 'This station never commits, pushes, or deploys automatically.'
    $Script:StatusTimer.Start()
    $header.PerformLayout()
    $Script:LblHeaderStatus.Left = [Math]::Max(200, ($header.ClientSize.Width - $Script:LblHeaderStatus.PreferredWidth - 28))
  })
$Form.Add_FormClosed({
    if ($Script:StatusTimer) { $Script:StatusTimer.Stop(); $Script:StatusTimer.Dispose() }
  })

[void]$Form.ShowDialog()
