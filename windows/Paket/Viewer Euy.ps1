param(
    [switch]$Install,
    [switch]$Verify,
    [string]$InstallRoot = (Join-Path $env:LOCALAPPDATA 'Viewer Euy')
)

$ErrorActionPreference = 'Stop'
$nodePath = 'runtime\node.exe'
$bridgePath = 'app\local-bridge'
$launcher = 'Buka Viewer Euy.cmd'
$root = if ($Install) { [IO.Path]::GetFullPath($InstallRoot) } else { $PSScriptRoot }
$previous = "$root.previous"

function Get-ViewerPort([string]$Value) {
    $port = 0
    if ([int]::TryParse($Value, [ref]$port) -and $port -ge 1024 -and $port -le 65535) {
        return $port
    }
}

function Get-ViewerProcess([string]$Root) {
    $exe = Join-Path $Root $nodePath
    Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
        Where-Object { $_.ExecutablePath -eq $exe -and $_.CommandLine -match '(?:^|[\s\\"])server\.cjs(?:[\s"]|$)' }
}

function Get-ViewerListener([string]$Root, [int]$PreferredPort) {
    $processes = @(Get-ViewerProcess $Root)
    if (!$processes.Count) { return }
    $listeners = Get-NetTCPConnection -State Listen -OwningProcess $processes.ProcessId -ErrorAction SilentlyContinue |
        Where-Object LocalAddress -eq '127.0.0.1'
    $listeners | Sort-Object @{Expression = { $_.LocalPort -ne $PreferredPort }}, LocalPort | Select-Object -First 1
}

function Test-ViewerHealth([int]$Port) {
    try {
        (Invoke-RestMethod "http://127.0.0.1:$Port/local/health" -TimeoutSec 1).app -eq 'viewer-euy-local'
    } catch {
        $false
    }
}

function Test-PortAvailable([int]$Port) {
    $socket = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
    try {
        $socket.ExclusiveAddressUse = $true
        $socket.Start()
        return $true
    } catch [Net.Sockets.SocketException] {
        return $false
    } finally {
        $socket.Stop()
    }
}

function Start-Viewer([string]$Root, [int]$PreferredPort) {
    $portFile = Join-Path $Root 'port.txt'
    $running = Get-ViewerListener $Root $PreferredPort
    if ($running -and (Test-ViewerHealth $running.LocalPort)) {
        Set-Content -LiteralPath $portFile -Value $running.LocalPort -Encoding Ascii
        return "http://127.0.0.1:$($running.LocalPort)/"
    }

    $stdout = Join-Path $Root 'server.log'
    $stderr = Join-Path $Root 'server-error.log'
    $oldEnv = $env:VIEWER_EUY_PORT
    try {
        foreach ($port in (@($PreferredPort) + @(17851..17860) | Select-Object -Unique)) {
            if (!(Test-PortAvailable $port)) { continue }
            $env:VIEWER_EUY_PORT = [string]$port
            $server = Start-Process -FilePath (Join-Path $Root $nodePath) -ArgumentList 'server.cjs' `
                -WorkingDirectory (Join-Path $Root $bridgePath) -WindowStyle Hidden -PassThru `
                -RedirectStandardOutput $stdout -RedirectStandardError $stderr
            try {
                for ($i = 0; $i -lt 24 -and !$server.HasExited; $i++) {
                    if (Test-ViewerHealth $port) {
                        $owner = Get-NetTCPConnection -State Listen -LocalPort $port -OwningProcess $server.Id -ErrorAction SilentlyContinue
                        if ($owner) {
                            Set-Content -LiteralPath $portFile -Value $port -Encoding Ascii
                            return "http://127.0.0.1:$port/"
                        }
                    }
                    Start-Sleep -Milliseconds 250
                }
                if ((Get-Content -LiteralPath $stderr -Raw) -match '\bEADDRINUSE\b') { continue }
                throw "Server Viewer Euy gagal dijalankan di port $port. Periksa $stderr."
            } catch {
                if (!$server.HasExited) { Stop-Process -InputObject $server -ErrorAction SilentlyContinue }
                throw
            }
        }
        throw 'Port lokal Viewer Euy sedang dipakai. Coba lagi setelah salah satu port 17851-17860 tersedia.'
    } finally {
        $env:VIEWER_EUY_PORT = $oldEnv
    }
}

function Copy-ViewerFiles([string]$Source, [string]$Destination, [string[]]$Exclude = @()) {
    $options = @('/E', '/XJ', '/R:1', '/W:1', '/NFL', '/NDL', '/NJH', '/NJS', '/NP')
    if ($Exclude.Count) { $options += @('/XD') + $Exclude }
    & robocopy.exe $Source $Destination @options | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Gagal menyalin file Viewer Euy (kode $LASTEXITCODE)." }
}

function Assert-ViewerIdle($Listener) {
    if (!$Listener) { return }
    $events = "http://127.0.0.1:$($Listener.LocalPort)/local/events"
    $state = Invoke-RestMethod $events -TimeoutSec 2
    if ($state.status -eq 'replaced') {
        $state = Invoke-RestMethod "${events}?generation=$($state.generation)" -TimeoutSec 2
    }
    if ($state.status -notin @('idle', 'error', 'disconnected', 'ended')) {
        throw 'Viewer Euy sedang terhubung atau mencoba terhubung ke LIVE. Putuskan LIVE di dashboard, lalu jalankan installer lagi.'
    }
}

function Move-ViewerDirectory([string]$Source, [string]$Destination) {
    # Windows may hold transient handles after stopping Node or scanning extracted files.
    for ($attempt = 0; $attempt -lt 24; $attempt++) {
        try { [IO.Directory]::Move($Source, $Destination); return }
        catch {
            if (!(Test-Path -LiteralPath $Source) -or (Test-Path -LiteralPath $Destination) -or $attempt -eq 23) { throw }
            Start-Sleep -Milliseconds 500
        }
    }
}

function Stop-ViewerProcesses([string]$Root) {
    foreach ($running in @(Get-ViewerProcess $Root)) {
        $process = Get-Process -Id $running.ProcessId -ErrorAction SilentlyContinue
        if (!$process) { continue }
        try {
            if (!$process.HasExited) { $process.Kill() }
            if (!$process.WaitForExit(10000)) { throw 'Server Viewer Euy belum berhenti. Tutup aplikasi lalu coba lagi.' }
        } finally { $process.Dispose() }
    }
    if (@(Get-ViewerProcess $Root).Count) { throw 'Server Viewer Euy masih berjalan; instalasi lama tidak diubah.' }
}

function Install-Viewer([int]$PreferredPort) {
    if ([IO.Path]::GetFileName($root) -ne 'Viewer Euy' -or $root -eq $PSScriptRoot) {
        throw 'Folder tujuan instalasi tidak valid.'
    }
    foreach ($directory in @($root, $previous)) {
        if ((Test-Path -LiteralPath $directory) -and
            ((Get-Item -LiteralPath $directory -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw "Folder instalasi tidak boleh berupa tautan: $directory."
        }
    }
    foreach ($required in @($nodePath, "$bridgePath\server.cjs", 'app\index.html', $launcher, 'version.txt')) {
        if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot $required) -PathType Leaf)) {
            throw 'Paket belum lengkap. Ekstrak seluruh ZIP terlebih dahulu.'
        }
    }
    if (!(Test-Path -LiteralPath $root) -and (Test-Path -LiteralPath $previous)) {
        Move-ViewerDirectory $previous $root
    }
    if (Test-Path -LiteralPath $previous) {
        throw "Cadangan instalasi sebelumnya masih ada di $previous. Periksa cadangan itu sebelum mencoba lagi."
    }

    $existing = Test-Path -LiteralPath (Join-Path $root $launcher)
    $version = (Get-Content -LiteralPath (Join-Path $PSScriptRoot 'version.txt') -Raw).Trim()
    if ($existing) { Write-Host "Memperbarui Viewer Euy ke $version..." }
    else { Write-Host "Memasang Viewer Euy $version..." }

    $stage = "$root.staging.$([guid]::NewGuid())"
    $swapped = $false
    $listener = Get-ViewerListener $root $PreferredPort
    if ($listener) { $PreferredPort = $listener.LocalPort }
    Assert-ViewerIdle $listener
    try {
        if (Test-Path -LiteralPath $root) {
            Copy-ViewerFiles $root $stage @((Join-Path $root 'app'), (Join-Path $root 'runtime'))
        }
        Copy-ViewerFiles $PSScriptRoot $stage
        Assert-ViewerIdle $listener
        Stop-ViewerProcesses $root
        if (Test-Path -LiteralPath $root) { Move-ViewerDirectory $root $previous }
        Move-ViewerDirectory $stage $root
        $swapped = $true
        $url = Start-Viewer $root $PreferredPort
    } catch {
        if ($swapped) {
            Stop-ViewerProcesses $root
            Move-ViewerDirectory $root $stage
        }
        if (Test-Path -LiteralPath $previous) { Move-ViewerDirectory $previous $root }
        if ($listener) {
            try { $null = Start-Viewer $root $PreferredPort }
            catch { Write-Warning "Versi lama dipulihkan tetapi gagal dimulai ulang: $_" }
        }
        throw
    } finally {
        if (Test-Path -LiteralPath $stage) { [IO.Directory]::Delete($stage, $true) }
    }

    if (Test-Path -LiteralPath $previous) {
        try {
            if ($Verify) { [IO.Directory]::Delete($previous, $true) }
            else {
                $archive = "$root.rollback.$([guid]::NewGuid())"
                Move-ViewerDirectory $previous $archive
                Write-Host "Cadangan aplikasi: $archive"
            }
        }
        catch { Write-Warning "Instalasi berhasil. Cadangan masih ada di $previous." }
    }
    if (!$Verify) {
        try {
            $desktop = [Environment]::GetFolderPath('DesktopDirectory')
            $shell = New-Object -ComObject WScript.Shell
            $shortcut = $shell.CreateShortcut((Join-Path $desktop 'Viewer Euy.lnk'))
            $shortcut.TargetPath = Join-Path $root $launcher
            $shortcut.WorkingDirectory = $root
            $shortcut.Save()
        } catch {
            Write-Warning "Pintasan desktop gagal dibuat. Gunakan $launcher di folder $root."
        }
    }
    return $url
}

$hash = [Security.Cryptography.SHA256]::Create()
try { $key = [Convert]::ToBase64String($hash.ComputeHash([Text.Encoding]::UTF8.GetBytes($root.ToLowerInvariant()))).Replace('/', '_') }
finally { $hash.Dispose() }
$mutex = New-Object Threading.Mutex($false, "Local\ViewerEuy-$key")
$locked = $false
try {
    try { $locked = $mutex.WaitOne([TimeSpan]::FromSeconds(60)) }
    catch [Threading.AbandonedMutexException] { $locked = $true }
    if (!$locked) { throw 'Viewer Euy sedang dipasang atau dibuka. Coba lagi sebentar.' }

    $preferred = Get-ViewerPort $env:VIEWER_EUY_PORT
    $portFile = Join-Path $root 'port.txt'
    if (!$preferred -and (Test-Path -LiteralPath $portFile)) {
        $preferred = Get-ViewerPort (Get-Content -LiteralPath $portFile -Raw)
    }
    if (!$preferred) { $preferred = 17851 }
    $url = if ($Install) { Install-Viewer $preferred } else { Start-Viewer $root $preferred }
    Write-Host "Viewer Euy siap di $url"
    if (!$Verify) { Start-Process $url }
} finally {
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
