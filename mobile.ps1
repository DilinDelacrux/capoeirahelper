$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = Get-Command node -ErrorAction SilentlyContinue
$port = if ($env:PORT) { $env:PORT } else { "4173" }

if (-not $node) {
  Write-Error "Node.js was not found. Install it from https://nodejs.org/"
  exit 1
}

$route = Get-NetRoute -DestinationPrefix "0.0.0.0/0" |
  Sort-Object RouteMetric |
  Select-Object -First 1
$ip = if ($route) {
  Get-NetIPAddress -AddressFamily IPv4 -InterfaceIndex $route.InterfaceIndex |
    Where-Object { $_.IPAddress -notlike "169.254.*" } |
    Select-Object -First 1 -ExpandProperty IPAddress
}

if (-not $ip) {
  Write-Error "No LAN IPv4 address found. Check Wi-Fi/Ethernet connection."
  exit 1
}

Set-Location $root
$env:HOST = "0.0.0.0"
$env:PORT = $port

Write-Host "Roda Lab mobile test URL:"
Write-Host "  http://$ip`:$port"
Write-Host ""
Write-Host "Phone and PC must be on the same Wi-Fi. Press Ctrl+C to stop."
& $node.Source server.js
