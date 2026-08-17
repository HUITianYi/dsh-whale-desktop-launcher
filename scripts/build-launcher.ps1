$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$source = Join-Path $projectRoot 'src\DeepSeekHarnessLauncher.cs'
$icon = Join-Path $projectRoot 'assets\whale-girl.ico'
$output = Join-Path $projectRoot 'assets\DeepSeek Harness.exe'

$compilerCandidates = @(
  'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe',
  'C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe'
)
$compiler = $compilerCandidates | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } |
  Select-Object -First 1

if (-not $compiler) {
  throw 'The .NET Framework C# compiler was not found.'
}

$compilerArgs = @(
  '/nologo',
  '/target:winexe',
  '/optimize+',
  '/platform:anycpu32bitpreferred',
  "/win32icon:$icon",
  "/out:$output",
  '/reference:System.dll',
  '/reference:System.Core.dll',
  '/reference:System.Windows.Forms.dll',
  $source
)

& $compiler @compilerArgs
if ($LASTEXITCODE -ne 0) {
  throw "C# compiler failed with exit code $LASTEXITCODE"
}

Write-Output "Built $output"
