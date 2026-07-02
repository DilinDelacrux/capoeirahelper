$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = Get-Command node -ErrorAction SilentlyContinue

if (-not $node) {
  Write-Error "Node.js was not found. Install it from https://nodejs.org/"
  exit 1
}

Set-Location $root
& $node.Source server.js
