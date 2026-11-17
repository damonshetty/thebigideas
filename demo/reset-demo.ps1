# Wipe the demo database and restore the saved copy (use if the demo data gets messed up). Takes the same switches as start-demo.ps1.
param([switch]$Portfolio, [ValidateSet('draft','on','off')][string]$Sliders = 'draft')
$app = Join-Path $PSScriptRoot 'tbi-demo-app'
if (Test-Path $app) { Push-Location $app; docker compose down -v; Pop-Location }
& (Join-Path $PSScriptRoot 'start-demo.ps1') -Portfolio:$Portfolio -Sliders $Sliders
