param(
    [string]$Path = "."
)

$resolved = Resolve-Path $Path -ErrorAction SilentlyContinue
if (-not $resolved) {
    Write-Error "Path not found: $Path"
    exit 1
}

$projectPath = $resolved.Path
$packageJsonPath = Join-Path $projectPath "package.json"
$packageJson = $null

if (Test-Path $packageJsonPath) {
    try {
        $packageJson = Get-Content -LiteralPath $packageJsonPath -Raw | ConvertFrom-Json
    }
    catch {
        Write-Warning "Could not parse package.json"
    }
}

$deps = @()
if ($packageJson) {
    if ($packageJson.dependencies) { $deps += $packageJson.dependencies.PSObject.Properties.Name }
    if ($packageJson.devDependencies) { $deps += $packageJson.devDependencies.PSObject.Properties.Name }
}

$signals = New-Object System.Collections.Generic.List[string]
$recommendations = New-Object System.Collections.Generic.List[string]

function Add-Recommendation {
    param([string]$Text)
    if (-not $recommendations.Contains($Text)) {
        $recommendations.Add($Text)
    }
}

function Has-Dep {
    param([string]$Name)
    return $deps -contains $Name
}

if (Has-Dep "electron") {
    $signals.Add("Electron detected")
    Add-Recommendation("Skill: programming")
    Add-Recommendation("Kit: desktop-app")
    Add-Recommendation("Prompts: feature-build, bugfix, architect")
    Add-Recommendation("Templates: architecture-brief, programming-task")
}

if ((Has-Dep "react") -or (Has-Dep "react-dom") -or (Has-Dep "vite")) {
    $signals.Add("React/Vite frontend detected")
    Add-Recommendation("Skill: programming")
    Add-Recommendation("Support skill: branding")
    Add-Recommendation("Kit: development-feature")
    Add-Recommendation("Prompts: feature-build, refactor")
}

if ((Has-Dep "@modelcontextprotocol/sdk") -or (Has-Dep "fastmcp") -or (Has-Dep "zod")) {
    $signals.Add("Integration/MCP-related stack detected")
    Add-Recommendation("Skill: integration")
    Add-Recommendation("Kit: mcp-server")
    Add-Recommendation("Support skills: research, programming")
}

if ((Has-Dep "playwright") -or (Has-Dep "@playwright/test") -or (Has-Dep "vitest")) {
    $signals.Add("Testing tooling detected")
    Add-Recommendation("Skill: programming")
    Add-Recommendation("Use: webapp-testing patterns and quality-gates")
}

if ($signals.Count -eq 0) {
    $signals.Add("No strong stack signal detected")
    Add-Recommendation("Skill: orchestration")
    Add-Recommendation("Support skill: research")
    Add-Recommendation("Kit: product-validation")
    Add-Recommendation("Prompts: orchestrator, comparison, deep-research")
}

Write-Output "Project: $projectPath"
Write-Output ""
Write-Output "Detected signals:"
$signals | ForEach-Object { Write-Output "- $_" }
Write-Output ""
Write-Output "Recommended A2 AGENT path:"
$recommendations | ForEach-Object { Write-Output "- $_" }

