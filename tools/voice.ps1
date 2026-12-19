# Rebuild English dialogue offline. See VOICES.md for the model files.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$ModelDirectory,
    [switch]$MissingOnly,
    [string]$Python = 'python'
)
$ErrorActionPreference = 'Stop'
$script = Join-Path $PSScriptRoot 'render_voice.py'
$options = @($script, $ModelDirectory)
if ($MissingOnly) { $options += '--only-missing' }
& $Python @options
if ($LASTEXITCODE -ne 0) { throw 'Voice rendering failed.' }
