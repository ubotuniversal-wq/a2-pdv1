param(
    [Parameter(Mandatory = $true)]
    [string]$Name
)

$root = Split-Path -Parent $PSScriptRoot
$template = Join-Path $root "projects\_template"
$projects = Join-Path $root "projects"
$target = Join-Path $projects $Name

if (-not (Test-Path $template)) {
    Write-Error "Template folder not found: $template"
    exit 1
}

if (Test-Path $target) {
    Write-Error "Project already exists: $target"
    exit 1
}

Copy-Item -LiteralPath $template -Destination $target -Recurse

$readme = Join-Path $target "README.md"
if (Test-Path $readme) {
    (Get-Content -LiteralPath $readme) -replace "Project Template", $Name | Set-Content -LiteralPath $readme
}

Write-Output "Project created: $target"

