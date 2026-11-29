param([string]$Dotnet = 'dotnet', [switch]$WindowsSmoke)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    & $Dotnet restore Slowly.sln --configfile NuGet.Config -p:NuGetAudit=false -m:1 /nr:false
    if ($LASTEXITCODE -ne 0) { throw 'Restore failed' }
    & $Dotnet build Slowly.sln -c Release --no-restore -m:1 /nr:false
    if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
    & $Dotnet tests/Slowly.Tests/bin/Release/net10.0/Slowly.Tests.dll
    if ($LASTEXITCODE -ne 0) { throw 'Tests failed' }
    if ($WindowsSmoke) {
        & $Dotnet src/Slowly.Windows/bin/Release/net10.0-windows/Slowly.dll --smoke-test --data-dir "$([IO.Path]::GetTempPath())/Slowly-Smoke" --smoke-report "$PSScriptRoot/windows-smoke-results.txt"
        if ($LASTEXITCODE -ne 0) { throw 'Windows smoke check failed' }
    }
}
finally { Pop-Location }
