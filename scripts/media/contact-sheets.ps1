# Generate timestamped contact sheets (~1 frame every 2 seconds) for all master videos
# Usage: .\scripts\media\contact-sheets.ps1

$ErrorActionPreference = "Stop"
$videoDir = Join-Path (Get-Location) "assets-source/videos"
$outDir = Join-Path (Get-Location) "assets-source/references/contact-sheets"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$videos = Get-ChildItem -Path $videoDir -File | Sort-Object Name

foreach ($video in $videos) {
  $base = [System.IO.Path]::GetFileNameWithoutExtension($video.Name)
  $outFile = Join-Path $outDir "$base-sheet-%02d.jpg"
  Write-Host "Generating contact sheet for $($video.Name) -> $outFile" -ForegroundColor Cyan

  # Sample 1 frame every 2 seconds (fps=0.5), scale to 480px wide, overlay timestamp, tile 4x4
  ffmpeg -y -i $video.FullName `
    -vf "fps=0.5,scale=480:-1,drawtext=fontfile='C\:/Windows/Fonts/arial.ttf':text='%{pts\:hms}':x=10:y=10:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.65,tile=4x4" `
    -q:v 3 $outFile
}

Write-Host "Contact sheets generated in $outDir" -ForegroundColor Green
