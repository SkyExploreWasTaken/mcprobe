#Requires -Version 5.1
param(
    [string]$NodeVersion = "22.12.0"
)

$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$RuntimeDir = Join-Path $ProjectRoot ".runtime"
$NodeDir = Join-Path $RuntimeDir "node"
$NodeExe = Join-Path $NodeDir "node.exe"
$NpmCmd = Join-Path $NodeDir "npm.cmd"

if (-not (Test-Path $NodeExe)) {
    $Arch = if ([Environment]::Is64BitOperatingSystem) {
        if ($env:PROCESSOR_ARCHITECTURE -eq "ARM64") { "arm64" } else { "x64" }
    } else {
        throw "32-bit Windows is not supported by this portable Node.js setup script."
    }

    $ArchiveName = "node-v$NodeVersion-win-$Arch"
    $ZipUrl = "https://nodejs.org/dist/v$NodeVersion/$ArchiveName.zip"
    $TempZip = Join-Path $RuntimeDir "$ArchiveName.zip"

    Write-Host "[mcprobe] Downloading portable Node.js v$NodeVersion ($Arch)..."
    New-Item -ItemType Directory -Path $RuntimeDir -Force | Out-Null
    Invoke-WebRequest -Uri $ZipUrl -OutFile $TempZip -UseBasicParsing

    Write-Host "[mcprobe] Extracting into .runtime\node..."
    Expand-Archive -Path $TempZip -DestinationPath $RuntimeDir -Force
    Remove-Item -Path $TempZip -Force

    if (Test-Path $NodeDir) {
        Remove-Item -Path $NodeDir -Recurse -Force
    }
    Rename-Item -Path (Join-Path $RuntimeDir $ArchiveName) -NewName "node"
} else {
    Write-Host "[mcprobe] Portable Node.js already present at .runtime\node"
}

$env:PATH = "$NodeDir;$env:PATH"

Write-Host "[mcprobe] Node.js version: $(& $NodeExe -v)"
Write-Host "[mcprobe] Installing local dependencies (node_modules)..."
Push-Location $ProjectRoot
try {
    & $NpmCmd install --no-audit --no-fund
} finally {
    Pop-Location
}

Write-Host ""
Write-Host "[mcprobe] Setup complete! You can now run:"
Write-Host "  .\mcprobe account login"
Write-Host "  .\mcprobe launch play.example.com"
