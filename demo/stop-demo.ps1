# Stop the demo (keeps the database, so the next start is quick).
Set-Location (Join-Path $PSScriptRoot 'tbi-demo-app'); docker compose stop
