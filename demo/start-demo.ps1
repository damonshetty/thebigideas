# The Big Ideas offline demo - start (run in PowerShell from this folder, or right-click > Run with PowerShell).
#   .\start-demo.ps1                     normal mode, weight sliders on with DRAFT data (the default demo)
#   .\start-demo.ps1 -Portfolio          portfolio (read-only showcase) mode
#   .\start-demo.ps1 -Sliders off        weight sliders hidden   (-Sliders on = real data only, no draft)
param([switch]$Portfolio, [ValidateSet('draft','on','off')][string]$Sliders = 'draft')
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$app  = Join-Path $root 'tbi-demo-app'
if (-not (Test-Path $app)) { Write-Host "Unzipping tbi-demo-app.zip ..."; Expand-Archive (Join-Path $root 'demo\tbi-demo-app.zip') -DestinationPath $root }

# 1. Docker Desktop running?
docker info *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Starting Docker Desktop ..."
  Start-Process 'C:\Program Files\Docker\Docker\Docker Desktop.exe'
  for ($i = 0; $i -lt 60; $i++) { Start-Sleep 5; docker info *> $null; if ($LASTEXITCODE -eq 0) { break } }
  if ($LASTEXITCODE -ne 0) { Write-Host "Docker Desktop did not start. Open it by hand, wait for 'Engine running', and run this again."; exit 1 }
}

# 2. Switches, then start (the first start builds the app: 5-15 minutes, needs internet once)
$env:TBI_DEMO_PORTFOLIO = if ($Portfolio) { 'true' } else { 'false' }
$env:TBI_DEMO_SLIDERS = $Sliders
Write-Host "Mode: portfolio=$($env:TBI_DEMO_PORTFOLIO), sliders=$Sliders"
Set-Location $app
docker compose up -d --build
if ($LASTEXITCODE -ne 0) { Write-Host "docker compose failed - see DEMO-GUIDE.md, Troubleshooting"; exit 1 }
Write-Host "Waiting for http://localhost:8090 ..."
$ok = $false
for ($i = 0; $i -lt 60; $i++) {
  try { if ((Invoke-WebRequest -UseBasicParsing http://localhost:8090/ranking -TimeoutSec 15).StatusCode -eq 200) { $ok = $true; break } } catch {}
  Start-Sleep 5
}
if ($ok) { Write-Host "SITE READY: http://localhost:8090"; Start-Process 'http://localhost:8090/' }
else { Write-Host "Site not answering yet - see DEMO-GUIDE.md, Troubleshooting"; docker compose logs --tail 30 }
