$root = Split-Path -Parent $PSScriptRoot

$checks = @(
    @{ Name = "start-here"; Path = "docs\guides\start-here.md" },
    @{ Name = "skills-index"; Path = "docs\guides\skills-index.md" },
    @{ Name = "templates-index"; Path = "docs\guides\templates-index.md" },
    @{ Name = "prompts-index"; Path = "docs\guides\prompts-index.md" },
    @{ Name = "workflow-index"; Path = "docs\guides\workflow-index.md" },
    @{ Name = "project-template"; Path = "projects\_template\README.md" },
    @{ Name = "new-project-script"; Path = "scripts\new-project.ps1" },
    @{ Name = "stack-recommender-script"; Path = "scripts\recommend-stack.ps1" }
)

foreach ($check in $checks) {
    $full = Join-Path $root $check.Path
    $ok = Test-Path $full
    $status = if ($ok) { "OK" } else { "MISSING" }
    Write-Output ("{0}: {1}" -f $check.Name, $status)
}

