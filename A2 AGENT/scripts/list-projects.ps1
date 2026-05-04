$root = Split-Path -Parent $PSScriptRoot
$projects = Join-Path $root "projects"

if (-not (Test-Path $projects)) {
    Write-Error "Projects folder not found: $projects"
    exit 1
}

Get-ChildItem -LiteralPath $projects -Directory |
    Where-Object { $_.Name -ne "_template" } |
    Select-Object Name, FullName

