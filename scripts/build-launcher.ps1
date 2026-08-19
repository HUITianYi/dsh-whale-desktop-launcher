$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$source = Join-Path $projectRoot 'src\DeepSeekHarnessLauncher.cs'
$icon = Join-Path $projectRoot 'assets\whale-girl.ico'
$output = Join-Path $projectRoot 'assets\DeepSeek Harness.exe'
$webViewCore = Join-Path $projectRoot 'assets\Microsoft.Web.WebView2.Core.dll'
$webViewWinForms = Join-Path $projectRoot 'assets\Microsoft.Web.WebView2.WinForms.dll'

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
  '/platform:x64',
  "/win32icon:$icon",
  "/out:$output",
  '/reference:System.dll',
  '/reference:System.Core.dll',
  '/reference:System.Drawing.dll',
  '/reference:System.Windows.Forms.dll',
  "/reference:$webViewCore",
  "/reference:$webViewWinForms",
  $source
)

& $compiler @compilerArgs
if ($LASTEXITCODE -ne 0) {
  throw "C# compiler failed with exit code $LASTEXITCODE"
}

Write-Output "Built $output"
