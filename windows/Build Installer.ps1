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
    foreach ($file in @('app.js','index.html','environment.js','living-world.js','local-bridge/server.cjs')) {
        Copy-Item -LiteralPath (Join-Path $repoRoot $file) -Destination (Join-Path $appRoot $file) -Force
    }
    $readme = Join-Path $package 'BACA DULU.txt'
    $notes = @(
        'Viewer Euy Local 0.9.0 Beta 6 - Windows x64'
        'Ekstrak seluruh ZIP, lalu klik dua kali Instal Viewer Euy.cmd.'
        'Installer mendeteksi instalasi lama dan memperbaruinya. Jika LIVE masih tersambung, putuskan LIVE dari dashboard terlebih dahulu.'
        'Tiga dunia baru: taman air mancur, hutan sawit dan medan peperangan. Pilih otomatis atau manual.'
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
