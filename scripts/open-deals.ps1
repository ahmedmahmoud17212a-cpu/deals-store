$ErrorActionPreference = 'Stop'
$projectDirectory = Split-Path -Parent $PSScriptRoot
$appUrl = 'http://127.0.0.1:3000/'

function Test-DealsReady {
    try {
        $manifest = Invoke-WebRequest -Uri ($appUrl + 'manifest.webmanifest') -UseBasicParsing -TimeoutSec 5
        $identity = $manifest.Content | ConvertFrom-Json
        if ($manifest.StatusCode -ne 200 -or $identity.short_name -ne 'Deals') { return $false }
        $page = Invoke-WebRequest -Uri $appUrl -UseBasicParsing -TimeoutSec 5
        return ($page.StatusCode -eq 200 -and $page.Content -match '<title>Deals')
    } catch { return $false }
}

function Test-PortInUse {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $connection = $client.ConnectAsync('127.0.0.1', 3000)
        return ($connection.Wait(1000) -and $client.Connected)
    } catch { return $false }
    finally { $client.Dispose() }
}

try {
    if (Test-DealsReady) {
        Start-Process $appUrl
        Write-Host 'Deals is open in your browser.'
        exit 0
    }
    if (Test-PortInUse) {
        throw 'Port 3000 is already in use, but it did not return the Deals app. Close the other app or run Deals manually on another port using the README. No process was stopped.'
    }

    $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
    $nodePath = if ($nodeCommand) { $nodeCommand.Source } else { $null }
    $bundledNode = Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
    if (-not $nodePath -and (Test-Path -LiteralPath $bundledNode -PathType Leaf)) { $nodePath = $bundledNode }
    if (-not $nodePath) { throw 'Install Node.js 22 or newer, reopen this folder, and follow README.md to install the dependencies.' }
    $nodeVersion = (& $nodePath --version).Trim()
    if ($LASTEXITCODE -ne 0 -or $nodeVersion -notmatch '^v(\d+)\.' -or [int]$Matches[1] -lt 22) {
        throw 'Node.js 22 or newer is required. Update Node.js, then try again.'
    }

    $nextCli = Join-Path $projectDirectory 'node_modules\next\dist\bin\next'
    if (-not (Test-Path -LiteralPath $nextCli -PathType Leaf)) {
        throw 'Dependencies are missing. Open this folder in VS Code, run npm install in its terminal, then double-click Open Deals.cmd again. See README.md.'
    }

    $logDirectory = Join-Path $projectDirectory 'data\launcher'
    New-Item -ItemType Directory -Path $logDirectory -Force | Out-Null
    $runId = [guid]::NewGuid().ToString('N')
    $outputLog = Join-Path $logDirectory ($runId + '.stdout.log')
    $errorLog = Join-Path $logDirectory ($runId + '.stderr.log')
    $server = Start-Process -FilePath $nodePath -ArgumentList ('"' + $nextCli + '" dev --hostname 127.0.0.1 --port 3000') -WorkingDirectory $projectDirectory -WindowStyle Hidden -RedirectStandardOutput $outputLog -RedirectStandardError $errorLog -PassThru
    Set-Content -LiteralPath (Join-Path $logDirectory 'last-server.pid') -Value $server.Id
    Write-Host 'Starting Deals. This can take a moment the first time...'

    $deadline = [DateTime]::UtcNow.AddSeconds(120)
    while ([DateTime]::UtcNow -lt $deadline) {
        if (Test-DealsReady) {
            Start-Process $appUrl
            Write-Host 'Deals is open in your browser. The local server keeps running in the background.'
            exit 0
        }
        $server.Refresh()
        if ($server.HasExited) { throw ('Deals could not start. Check the local server logs in ' + $logDirectory + ' or run npm run dev in VS Code to see the error.') }
        Start-Sleep -Milliseconds 500
    }
    throw ('Deals has not become ready yet. Check the local server logs in ' + $logDirectory + ' or open ' + $appUrl + ' after it finishes starting. No process was stopped.')
} catch {
    Write-Host ('Unable to open Deals: ' + $_.Exception.Message) -ForegroundColor Red
    exit 1
}
