# Inspect all master videos in assets-source/videos using ffprobe
# Usage: pwsh -File scripts/media/inspect.ps1 (or .\scripts\media\inspect.ps1)

$ErrorActionPreference = "Stop"
$videoDir = Join-Path (Get-Location) "assets-source/videos"

if (-not (Test-Path $videoDir)) {
  Write-Error "Directory not found: $videoDir"
}

$videos = Get-ChildItem -Path $videoDir -File | Sort-Object Name
$totalBytes = 0

foreach ($video in $videos) {
  $totalBytes += $video.Length
  $sizeMB = [math]::Round($video.Length / 1MB, 2)
  Write-Host "=== $($video.Name) ($sizeMB MB) ===" -ForegroundColor Cyan

  ffprobe -v error -show_entries format=duration,bit_rate `
    -show_entries stream=codec_type,codec_name,width,height,display_aspect_ratio,r_frame_rate,channels `
    -of default=noprint_wrappers=1 $video.FullName
  Write-Host ""
}

$totalMB = [math]::Round($totalBytes / 1MB, 2)
Write-Host "Total master footage size: $totalMB MB ($($videos.Count) files)" -ForegroundColor Green
