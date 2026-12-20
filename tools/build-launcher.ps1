[CmdletBinding()]
param([switch]$ParentOnly)

$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler -PathType Leaf)) {
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
}

$iconBuilder = Join-Path $PSScriptRoot ("IconArt-" + [guid]::NewGuid().ToString('N') + ".exe")
$icon = Join-Path $PSScriptRoot 'Snowbell.ico'
$labIcon = Join-Path $PSScriptRoot 'DragonLab.ico'
$parentIcon = Join-Path $PSScriptRoot 'Parent.ico'
$root = Split-Path $PSScriptRoot -Parent
try {
    & $compiler /nologo /optimize+ /target:exe /r:System.Drawing.dll "/out:$iconBuilder" (Join-Path $PSScriptRoot 'IconArt.cs')
    if ($LASTEXITCODE -ne 0) { throw 'Could not compile the icon renderer.' }
    if (-not $ParentOnly) {
        & $iconBuilder $icon
        if ($LASTEXITCODE -ne 0) { throw 'Could not render the game icon.' }
        & $iconBuilder $labIcon --lab
        if ($LASTEXITCODE -ne 0) { throw 'Could not render the lab icon.' }
    }
    & $iconBuilder $parentIcon --parent
    if ($LASTEXITCODE -ne 0) { throw 'Could not render the parent icon.' }
} finally {
    if (Test-Path -LiteralPath $iconBuilder -PathType Leaf) { Remove-Item -LiteralPath $iconBuilder -Force }
}
function Build-SnowbellLauncher([string]$name, [string]$iconPath, [string]$mode) {
    $launcher = Join-Path $root $name
    & $compiler /nologo /optimize+ /platform:anycpu /target:winexe /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll "/define:$mode" "/win32icon:$iconPath" "/out:$launcher" (Join-Path $PSScriptRoot 'Launcher.cs') (Join-Path $PSScriptRoot 'SkillBridge.cs')
    if ($LASTEXITCODE -ne 0) { throw "Could not compile $name." }
    Write-Output "Built $launcher"
}
if (-not $ParentOnly) {
    Build-SnowbellLauncher 'Play Snowbell.exe' $icon 'STANDARD'
    Build-SnowbellLauncher 'Snowbell Dragon Lab.exe' $labIcon 'LAB'
}
Build-SnowbellLauncher 'Snowbell Parent.exe' $parentIcon 'PARENT'
