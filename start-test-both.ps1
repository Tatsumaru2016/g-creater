# G.creater local test: Web Demo :5173 + Trial :5174
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

Write-Host ""
Write-Host "G.creater - Web Demo + Trial"
Write-Host "Web Demo: http://localhost:5173"
Write-Host "Trial:    http://localhost:5174"
Write-Host ""

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Error "Node.js not found. Install from https://nodejs.org/"
}
if (-not (Test-Path "node_modules")) {
    Write-Host "[INFO] npm install..."
    npm install
}

Write-Host "[INFO] Freeing ports 5173 / 5174 if in use..."
& "$PSScriptRoot\scripts\free-dev-ports.bat" 5173 5174 | Out-Null

Start-Process cmd -ArgumentList '/k', "cd /d `"$PSScriptRoot`" && npm run dev:web-demo" -WindowStyle Normal
Start-Sleep -Seconds 3
Start-Process cmd -ArgumentList '/k', "cd /d `"$PSScriptRoot`" && npm run dev:trial" -WindowStyle Normal

Write-Host "[INFO] Two server windows opened. Stop each with Ctrl+C."
