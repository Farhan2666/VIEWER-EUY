param(
    [Parameter(Mandatory)][string]$Beta4Zip,
    [Parameter(Mandatory)][string]$OutputZip
)

$ErrorActionPreference = 'Stop'
$expectedHash = '5df8867cb6de2bbb6489a6972b7ab90cbd6d3323d307effe073077617acc21b6'
if ((Get-FileHash -LiteralPath $Beta4Zip -Algorithm SHA256).Hash -ne $expectedHash) {
    throw 'Checksum paket Beta 4 tidak cocok.'
}
$output = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputZip)
if (Test-Path -LiteralPath $output) { throw "File sudah ada: $output" }
$parent = [IO.Path]::GetDirectoryName($output)
[IO.Directory]::CreateDirectory($parent) | Out-Null
$sourceParent = Split-Path -Parent (Resolve-Path -LiteralPath $Beta4Zip).Path
$stage = Join-Path $sourceParent ('viewer-package-' + [guid]::NewGuid())
$temporaryZip = "$stage.zip"
try {
    Expand-Archive -LiteralPath $Beta4Zip -DestinationPath $stage
    $package = Join-Path $stage 'Viewer Euy'
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Instal Viewer Euy.cmd') -Destination $package -Force
    foreach ($file in @('Buka Viewer Euy.cmd', 'Viewer Euy.ps1', 'version.txt')) {
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot "Paket\$file") -Destination (Join-Path $package 'Paket') -Force
    }
    $appRoot = Join-Path $package 'Paket\app'
    $repoRoot = Split-Path -Parent $PSScriptRoot
    $manifest = Get-Content -Raw -LiteralPath (Join-Path $repoRoot 'version.json') | ConvertFrom-Json
    $installed = (Get-Content -Raw -LiteralPath (Join-Path $package 'Paket/version.txt')).Trim()
    if ($manifest.version -ne $installed) { throw 'Versi paket dan manifest berbeda.' }
    foreach ($file in @('room-sync.js','studio.js','studio.css','index.html','playlist.html','playlist-overlay.js','streamdeck-ui.js','score-ui.js','streamdeck-overlay.html','streamdeck-counter.html','streamdeck-remote.html','atlas.js','cosmetics.js','wardrobe-art.js','party.js','raid.js','sprite-frames.js','raid-visual.js','raid-art.js','engine.js','motion.js','gift-choreo.js','gift-preview.html','face-atlas.js','faces.js','wardrobe.js','live.js','account.js','environment.js','living-world.js','music-visual.js','music-ui.js','app.js','ml-hero-catalog.js','anime-catalog.js','ml-heroes.js','hero-preview.html','version.json','README.md','room-store.js','api/room.js','local-bridge/server.cjs','local-bridge/bridge.cjs','local-bridge/progress.cjs','local-bridge/music.cjs','local-bridge/streamdeck.cjs','local-bridge/package.json')) {
        Copy-Item -LiteralPath (Join-Path $repoRoot $file) -Destination (Join-Path $appRoot $file) -Force
    }
    if (!(Test-Path (Join-Path $repoRoot 'sprites\manifest.json'))) { throw 'Sprite sheets belum dibangun.' }
    Copy-Item -LiteralPath (Join-Path $repoRoot 'sprites') -Destination $appRoot -Recurse -Force
    Copy-Item -LiteralPath (Join-Path $repoRoot 'assets') -Destination $appRoot -Recurse -Force
    Copy-Item -LiteralPath (Join-Path $repoRoot 'brave-extension') -Destination $appRoot -Recurse -Force
    Copy-Item -LiteralPath (Join-Path $repoRoot 'map-lite') -Destination $appRoot -Recurse -Force
    $readme = Join-Path $package 'BACA DULU.txt'
    $notes = @(
        "Viewer Euy Local $installed - Windows x64"
        'Beta 23: satu dashboard mengendalikan sesi. Tab tambahan dapat memantau overlay.'
        'Gunakan Matikan server setelah LIVE. Tunggu konfirmasi penyimpanan sebelum menutup browser.'
        'Pembaruan ML 3: tujuh map HD, kunjungan desa, 133 hero dan perbaikan tampilan ringan.'
        'Ekstrak seluruh ZIP, lalu klik dua kali Instal Viewer Euy.cmd.'
        'Installer mendeteksi instalasi lama dan memperbaruinya. Jika LIVE masih tersambung, putuskan LIVE dari dashboard terlebih dahulu.'
        'Host dapat muncul tanpa follow diri sendiri; komentar biasa mengumpulkan avatar selama 12 detik.'
        'Atur level manual di Viewer Manager. Progres baru disimpan di folder Viewer Euy.data di samping folder instalasi.'
        'Untuk memigrasikan data Beta 8, pertama buka dengan browser dan port lama sebelum mengganti alamat.'
        'Music beta: aktifkan di dashboard, pasang ekstensi app/brave-extension di brave://extensions, lalu pairing pada satu tab YouTube.'
        'Reload ekstensi 0.2.0 lalu pairing. Viewer komentar !play judul lagu tanpa link atau API key. Rooftop Club dan beat analyzer lokal.'
        'World Boss: aktifkan raid, pilih boss, spawn saat LIVE. Uji pertarungan dan kabur tanpa XP asli.'
        'Wardrobe: 44 styles, 77 cosmetic items, seven independent slots, level 100. Original avatar roster retained.'
        'Dance eksperimental: nonaktif saat upgrade, uji 10/30/50/100 avatar sebelum mengaktifkan. Uji dance + gift membuka demo terpisah; gift mendapat prioritas.'
        'Playlist: salin link playlist terpisah dari dashboard untuk TikTok LIVE Studio atau OBS. Avatar tetap mengikuti beat.'
        'Tiga dunia lama: taman air mancur, hutan sawit dan medan peperangan. Pilih otomatis atau manual.'
        '10 mode animasi gift, uji setiap mode di dashboard; gift streak memiliki reaksi awal tanpa menghitung XP ganda.'
        'Command baru !ssj / !supersaiyan, !kamehameha / !kameha, !normal; aktifkan di dashboard.'
        'Matikan server dari dashboard setelah LIVE selesai; buka pintasan Viewer Euy untuk menyalakan lagi.'
        'Pintasan Viewer Euy memakai kembali port yang tersimpan. Jika port tersebut sedang terpakai, gunakan alamat baru yang dibuka oleh installer.'
        'Jika alamat dashboard berubah, browser dan TikTok LIVE Studio memperlakukannya sebagai alamat berbeda. Salin ulang link overlay dari dashboard.'
        ''
    )
    Add-Content -LiteralPath $readme -Value (@('') + $notes) -Encoding UTF8
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::CreateFromDirectory($stage, $temporaryZip, [IO.Compression.CompressionLevel]::Optimal, $false)
    [IO.File]::Move($temporaryZip, $output)
} finally {
    [IO.File]::Delete($temporaryZip)
    if (Test-Path -LiteralPath $stage) { [IO.Directory]::Delete($stage, $true) }
}
