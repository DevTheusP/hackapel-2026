$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)  # raiz do repo (o script fica em geral/scripts/)
$source = Get-Item -LiteralPath (Join-Path $root '.claude/skills')
$parent = Join-Path $root '.agents'
if (-not (Test-Path -LiteralPath $parent)) {
    New-Item -ItemType Directory -Path $parent | Out-Null
}
$path = Join-Path $parent 'skills'
$existing = Get-Item -LiteralPath $path -Force -ErrorAction SilentlyContinue
if ($existing) {
    if ($existing.LinkType -ne 'Junction' -or @($existing.Target)[0] -ne $source.FullName) {
        throw "Ja existe outro item em $path. Nada foi substituido."
    }
} else {
    New-Item -ItemType Junction -Path $path -Target $source.FullName | Out-Null
}
$count = @(Get-ChildItem -Path "$path/*/SKILL.md" -File).Count
Write-Output "$count skills disponiveis em $path"
