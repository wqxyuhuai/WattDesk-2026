$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$port = 4175

$env:WATTDESK_PREVIEW_PORT = [string]$port
$env:WATTDESK_DATA_SOURCE = 'stub'
Set-Location $root

while ($true) {
  $listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  if (-not $listener) {
    & node server.js
  }
  Start-Sleep -Seconds 2
}
