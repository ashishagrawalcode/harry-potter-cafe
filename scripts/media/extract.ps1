# Extract all visually verified clips at 720p (faststart, yuv420p, muted) + WebP posters
# Usage: .\scripts\media\extract.ps1

$ErrorActionPreference = "Stop"
$srcDir = Join-Path (Get-Location) "assets-source/videos"
$vidOut = Join-Path (Get-Location) "apps/web/public/assets/videos"
$imgOut = Join-Path (Get-Location) "apps/web/public/assets/images/posters"

$folders = @("entrance", "food", "potions", "houses", "transitions", "secrets")
foreach ($f in $folders) {
  New-Item -ItemType Directory -Force -Path (Join-Path $vidOut $f) | Out-Null
}
New-Item -ItemType Directory -Force -Path $imgOut | Out-Null

function Extract-Clip($file, $start, $dur, $outRel) {
  $inPath = Join-Path $srcDir $file
  $outPath = Join-Path $vidOut $outRel
  ffmpeg -y -ss $start -i $inPath -t $dur -vf "scale=1280:-2" -c:v libx264 -crf 24 -pix_fmt yuv420p -movflags +faststart -an $outPath
}

function Extract-Poster($file, $at, $outName) {
  $inPath = Join-Path $srcDir $file
  $outPath = Join-Path $imgOut $outName
  ffmpeg -y -ss $at -i $inPath -frames:v 1 -c:v libwebp -quality 82 $outPath
}

# CIN-001: Entrance & Great Hall
Extract-Clip "CIN-001-entrance.mp4" 0 5 "entrance/gateway-opening.mp4"
Extract-Clip "CIN-001-entrance.mp4" 5 6 "entrance/great-hall-arrival.mp4"
Extract-Clip "CIN-001-entrance.mp4" 22 3 "transitions/golden-mist.mp4"
Extract-Poster "CIN-001-entrance.mp4" 4 "gateway-poster.webp"

# CIN-002: Discover Magic (Spellbook & Invitation)
Extract-Clip "CIN-002-discover-magic.mp4" 0 5 "secrets/spellbook-reveal.mp4"
Extract-Clip "CIN-002-discover-magic.mp4" 15 5 "entrance/reservation-invitation.mp4"
Extract-Poster "CIN-002-discover-magic.mp4" 2 "spellbook-poster.webp"

# CIN-003: Enchanted Feast
Extract-Clip "CIN-003-enchanted-feast.mp4" 0 7 "food/butterbeer-showcase.mp4"
Extract-Clip "CIN-003-enchanted-feast.mp4" 9 7 "food/burger-exploded.mp4"
Extract-Poster "CIN-003-enchanted-feast.mp4" 12 "feast-poster.webp"

# CIN-004: Potion Lab (verified contact-sheet timestamps)
Extract-Clip "CIN-004-potion-lab.mp4" 0 7 "potions/laboratory-entrance.mp4"
Extract-Clip "CIN-004-potion-lab.mp4" 7 8 "potions/floating-ingredients.mp4"
Extract-Clip "CIN-004-potion-lab.mp4" 15 8 "potions/potion-brewing.mp4"
Extract-Clip "CIN-004-potion-lab.mp4" 38 7 "potions/potion-ready.mp4"
Extract-Poster "CIN-004-potion-lab.mp4" 4 "potion-poster.webp"

# CIN-005: Sorting Ceremony & Houses (verified contact-sheet timestamps)
Extract-Clip "CIN-005-sorting-ceremony.mp4" 0 7 "houses/sorting-hat-awakening.mp4"
Extract-Clip "CIN-005-sorting-ceremony.mp4" 7 4.5 "houses/gryffindor-reveal.mp4"
Extract-Clip "CIN-005-sorting-ceremony.mp4" 11.5 4.5 "houses/slytherin-reveal.mp4"
Extract-Clip "CIN-005-sorting-ceremony.mp4" 17 4.5 "houses/ravenclaw-reveal.mp4"
Extract-Clip "CIN-005-sorting-ceremony.mp4" 21.5 4.5 "houses/hufflepuff-reveal.mp4"
Extract-Clip "CIN-005-sorting-ceremony.mp4" 27 8 "houses/house-hourglasses.mp4"
Extract-Clip "CIN-005-sorting-ceremony.mp4" 36 9 "houses/house-cup.mp4"
Extract-Poster "CIN-005-sorting-ceremony.mp4" 3 "sorting-poster.webp"

# CIN-006: Secrets & Enchantments (verified contact-sheet timestamps)
Extract-Clip "CIN-006-secrets-enchantments.mp4" 0 5 "transitions/golden-smoke-transition.mp4"
Extract-Clip "CIN-006-secrets-enchantments.mp4" 10 5 "secrets/enchanted-trunk.mp4"
Extract-Clip "CIN-006-secrets-enchantments.mp4" 15.5 5.5 "secrets/golden-snitch.mp4"
Extract-Clip "CIN-006-secrets-enchantments.mp4" 27.5 5.5 "secrets/secret-door.mp4"
Extract-Clip "CIN-006-secrets-enchantments.mp4" 33.5 5.5 "secrets/crystal-ball.mp4"
Extract-Poster "CIN-006-secrets-enchantments.mp4" 12 "secrets-poster.webp"

Write-Host "All sorted 720p clips and posters extracted successfully." -ForegroundColor Green
