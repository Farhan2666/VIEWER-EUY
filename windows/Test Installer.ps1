param(
    [Parameter(Mandatory)][string]$InstallerZip,
    [Parameter(Mandatory)][string]$TestDirectory
)

$ErrorActionPreference = 'Stop'
$workspace = [IO.Path]::GetFullPath($TestDirectory)
if (Test-Path -LiteralPath $workspace) { throw "Test directory already exists: $workspace" }
[IO.Directory]::CreateDirectory($workspace) | Out-Null
$root = Join-Path $workspace 'Viewer Euy'
$node = Join-Path $root 'runtime\node.exe'
$expanded = Join-Path $workspace 'package'
$fixture = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
$oldPort = $env:VIEWER_EUY_PORT

function Stop-TestViewer {
    Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
        Where-Object ExecutablePath -eq $node |
        ForEach-Object {
            Stop-Process -Id $_.ProcessId -ErrorAction SilentlyContinue
            Wait-Process -Id $_.ProcessId -Timeout 5 -ErrorAction SilentlyContinue
        }
}

function Invoke-TestInstall {
    $script = Join-Path $expanded 'Viewer Euy\Paket\Viewer Euy.ps1'
    $arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$script`" -Install -Verify -InstallRoot `"$root`""
    $stdout = Join-Path $workspace 'installer-output.log'
    $stderr = Join-Path $workspace 'installer-error.log'
    $installer = Start-Process powershell.exe -ArgumentList $arguments -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput $stdout -RedirectStandardError $stderr
    Wait-Process -InputObject $installer -Timeout 180
    if ($installer.ExitCode) { throw (Get-Content -LiteralPath $stderr -Raw) }
    return (Get-Content -LiteralPath $stdout -Raw)
}

try {
    Expand-Archive -LiteralPath $InstallerZip -DestinationPath $expanded
    $fixture.Start()
    $blockedPort = $fixture.LocalEndpoint.Port
    $env:VIEWER_EUY_PORT = [string]$blockedPort
    $fresh = Invoke-TestInstall
    $port = [int](Get-Content -LiteralPath (Join-Path $root 'port.txt'))
    if ($fresh -notmatch 'Memasang Viewer Euy' -or $port -eq $blockedPort) {
        throw 'Fresh install did not detect the port conflict.'
    }
    $url = "http://127.0.0.1:$port"
    if ((Invoke-RestMethod "$url/local/health" -TimeoutSec 5).app -ne 'viewer-euy-local') { throw 'Dashboard server is unhealthy.' }
    if ((Invoke-WebRequest "$url/" -UseBasicParsing -TimeoutSec 5).Content -notmatch 'environmentMode') { throw 'Background controls missing.' }
    Write-Output 'Passed fresh install and occupied-port fallback.'

    $previousPid = @(Get-NetTCPConnection -State Listen -LocalPort $port).OwningProcess
    # Simulate an existing Beta 4 install, which had neither a version marker nor a saved port.
    [IO.File]::Delete((Join-Path $root 'version.txt'))
    [IO.File]::Delete((Join-Path $root 'port.txt'))
    Set-Content -LiteralPath (Join-Path $root 'test-state.txt') -Value 'keep me'
    $upgraded = Invoke-TestInstall
    $newPid = @(Get-NetTCPConnection -State Listen -LocalPort $port).OwningProcess
    if ($upgraded -notmatch 'Memperbarui Viewer Euy' -or $newPid -eq $previousPid) { throw 'Upgrade did not replace the running server.' }
    if ((Get-Content -LiteralPath (Join-Path $root 'test-state.txt')) -ne 'keep me') { throw 'Upgrade lost existing local state.' }
    if ((Get-Content -LiteralPath (Join-Path $root 'version.txt')) -ne '0.9.0-beta.23.0') { throw 'Installed version is incorrect.' }
    Write-Output 'Passed upgrade and local state preservation.'
    $probe = [Net.Sockets.TcpClient]::new()
    try { $probe.Connect('127.0.0.1', $blockedPort) }
    finally { $probe.Dispose() }

    Stop-TestViewer
    $env:VIEWER_EUY_PORT = $null
    $launcher = Join-Path $root 'Buka Viewer Euy.cmd'
    $cmd = Start-Process cmd.exe -ArgumentList "/d /c `"`"$launcher`" --verify`"" -WindowStyle Hidden -PassThru
    Wait-Process -InputObject $cmd -Timeout 30
    if ($cmd.ExitCode -or (Invoke-RestMethod "$url/local/health" -TimeoutSec 5).app -ne 'viewer-euy-local') {
        throw 'The launcher did not reopen the saved port.'
    }
    $page = Invoke-WebRequest "$url/?demo=1&local=1" -UseBasicParsing
    if ($page.Content -notmatch 'visitTest' -or $page.Content -notmatch 'mobile1') { throw 'HD village or compact renderer missing.' }
    foreach ($theme in @('garden','palm','battlefield','rooftop','mbg','kopdes','sd')) {
        $bg = Invoke-WebRequest "$url/map-lite/$theme.webp" -UseBasicParsing
        if ($bg.StatusCode -ne 200 -or $bg.Headers['Content-Type'] -notcontains 'image/webp' -or $bg.RawContentLength -lt 1000) { throw "Invalid map $theme" }
    }
    if ((Invoke-WebRequest "$url/ml-heroes.js" -UseBasicParsing).StatusCode -ne 200) { throw 'ML script missing.' }
    if ((Invoke-WebRequest "$url/anime-catalog.js" -UseBasicParsing).StatusCode -ne 200) { throw 'Anime catalog script missing.' }
    if ((Invoke-RestMethod "$url/version.json" -TimeoutSec 5).version -ne '0.9.0-beta.23.0') { throw 'Invalid update version.' }
    if ((Invoke-WebRequest "$url/room-sync.js" -UseBasicParsing).Content -notmatch 'ViewerSync') { throw 'Room sync script missing.' }
    if ((Invoke-WebRequest "$url/version.json" -UseBasicParsing).StatusCode -ne 200) { throw 'Version marker missing.' }
    foreach ($asset in @('assets/anime-packs/naruto/portraits.png','assets/anime-packs/naruto/naruto/idle-0.png','assets/anime-packs/onepiece/portraits.png','assets/anime-packs/onepiece/luffy/idle-0.png','assets/anime-packs/jjk/portraits.png','assets/anime-packs/jjk/gojo/idle-0.png','assets/anime-packs/kny/portraits.png','assets/anime-packs/kny/tanjiro/idle-0.png','assets/anime-packs/aot/portraits.png','assets/anime-packs/aot/eren/idle-0.png')) {
        $resp = Invoke-WebRequest "$url/$asset" -UseBasicParsing
        if ($resp.StatusCode -ne 200 -or $resp.Headers['Content-Type'] -notmatch 'image/png' -or $resp.RawContentLength -lt 1000) { throw "Missing anime asset $asset" }
    }
    if ($page.Content -notmatch 'stopServer' -or $page.Content -notmatch 'living-world.js' -or $page.Content -notmatch 'value="palm"') { throw 'Beta 6 dashboard controls missing.' }
    if ((Invoke-WebRequest "$url/living-world.js" -UseBasicParsing).Content -notmatch 'ViewerWorld') { throw 'Living world script missing.' }
    if ($page.Content -notmatch 'giftFxTest' -or (Invoke-WebRequest "$url/motion.js" -UseBasicParsing).Content -notmatch 'giftfx' -or (Invoke-WebRequest "$url/live.js" -UseBasicParsing).Content -notmatch 'gift-preview') { throw 'Beta 7 gift runtime missing.' }
    & $node --check (Join-Path $root 'app\local-bridge\bridge.cjs')
    if ($LASTEXITCODE) { throw 'Packaged bridge syntax invalid.' }
    if ($page.Content -notmatch 'powerEnabled' -or $page.Content -notmatch '!kamehameha' -or (Invoke-WebRequest "$url/motion.js" -UseBasicParsing).Content -notmatch 'powerPhase') { throw 'Beta 8 power runtime missing.' }
    if ($page.Content -notmatch 'musicTools' -or $page.Content -notmatch 'value="rooftop"') { throw 'Music dashboard missing.' }
    if (!(Test-Path -LiteralPath (Join-Path $root 'app\brave-extension\manifest.json'))) { throw 'Music extension missing.' }
    if ((Invoke-RestMethod "$url/local/music/status" -TimeoutSec 5).settings.enabled) { throw 'Music must be disabled by default.' }
    if ($page.Content -notmatch 'playlistCopy' -or $page.Content -notmatch 'playlistPreview') { throw 'Playlist dashboard controls missing.' }
    $playlistPage = Invoke-WebRequest "$url/playlist.html?rows=3" -UseBasicParsing
    if ($playlistPage.Content -notmatch 'playlist-overlay.js' -or $playlistPage.Content -match 'id="world"') { throw 'Standalone playlist page missing.' }
    $playlistData = Invoke-RestMethod "$url/local/music/playlist" -TimeoutSec 5
    if ($playlistData.enabled -or $playlistData.state -ne 'disabled' -or $playlistData.total -ne 0) { throw 'Disabled playlist projection invalid.' }
    & $node --check (Join-Path $root 'app\playlist-overlay.js')
    if ($LASTEXITCODE) { throw 'Playlist script syntax invalid.' }
    if ((Invoke-RestMethod "$url/local/music/status" -TimeoutSec 5).settings.dance) { throw 'Experimental auto dance must be disabled by default.' }
    if ($page.Content -notmatch 'musicDemoCount' -or $page.Content -notmatch 'musicDanceMode' -or $page.Content -notmatch 'musicGiftDanceTest') { throw 'Dance and gift demo controls missing.' }
    if ((Invoke-WebRequest "$url/music-visual.js" -UseBasicParsing).Content -notmatch 'Side Shuffle') { throw 'Dance choreography missing.' }
    foreach ($file in @('gift-choreo.js','gift-preview.html')) { if ((Invoke-WebRequest "$url/$file" -UseBasicParsing).StatusCode -ne 200) { throw "Missing gift visual asset $file" } }
    if ((Invoke-WebRequest "$url/raid-art.js" -UseBasicParsing).StatusCode -ne 200) { throw 'Boss art runtime missing.' }
    if ($page.Content -notmatch 'raidSpawn' -or $page.Content -notmatch 'sprite-frames.js') { throw 'Raid dashboard missing.' }
    $wardrobe = Invoke-WebRequest "$url/assets/wardrobe-v17.png" -UseBasicParsing
    if ($wardrobe.StatusCode -ne 200 -or $wardrobe.Headers['Content-Type'] -notmatch 'image/png') { throw 'Wardrobe PNG missing from installer.' }
    foreach ($script in @('cosmetics.js','wardrobe-art.js')) { if ((Invoke-WebRequest "$url/$script" -UseBasicParsing).StatusCode -ne 200) { throw "Missing $script" } }
    $manifest = Invoke-RestMethod "$url/sprites/manifest.json" -TimeoutSec 5
    if ($manifest.artVersion -ne 19 -or $manifest.characters -ne 30 -or $manifest.bosses -ne 6 -or @(Get-ChildItem (Join-Path $root 'app\sprites') -Filter '*.png').Count -ne 126) { throw 'Sprite pack incomplete.' }
    $sprite = Invoke-WebRequest "$url/sprites/00-battle.png" -UseBasicParsing
    if ($sprite.StatusCode -ne 200 -or $sprite.Headers['Content-Type'] -notmatch 'image/png') { throw 'Sprite endpoint failed.' }
    $deny = $false
    try { Invoke-RestMethod "$url/local/shutdown" -Method Post -ContentType 'application/json' -Body '{}' -Headers @{'X-Viewer-Local'='1';'Origin'='http://example.invalid'} | Out-Null }
    catch { if ([int]$_.Exception.Response.StatusCode -eq 403) { $deny=$true } }
    if (!$deny) { throw 'Cross-origin shutdown was not rejected.' }
    $listener = Get-NetTCPConnection -State Listen -LocalPort $port
    $owner = $listener.OwningProcess
    $reply = Invoke-RestMethod "$url/local/shutdown" -Method Post -ContentType 'application/json' -Body '{}' -Headers @{'X-Viewer-Local'='1';'Origin'=$url}
    if (!$reply.ok) { throw 'Shutdown request not accepted.' }
    Wait-Process -Id $owner -Timeout 10 -ErrorAction SilentlyContinue
    if (Get-Process -Id $owner -ErrorAction SilentlyContinue) { throw 'Server process did not stop.' }
    Write-Output 'Passed fresh install, occupied-port fallback, upgrade, local state preservation, reopen on saved port, dashboard map controls and protected shutdown.'
} finally {
    $env:VIEWER_EUY_PORT = $oldPort
    $fixture.Stop()
    Stop-TestViewer
}
