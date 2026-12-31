param(
  [Parameter(Mandatory=$true)][string]$InputPath,
  [Parameter(Mandatory=$true)][string]$OutputPath,
  [int]$MaxSize = 320
)

Add-Type -AssemblyName System.Drawing

$src = [System.Drawing.Bitmap]::FromFile($InputPath)
# Boyutu küçült (hızlı işleme + keskin görünüm)
$scale = [Math]::Min($MaxSize / $src.Width, $MaxSize / $src.Height)
$w = [Math]::Max(1, [int][Math]::Round($src.Width * $scale))
$h = [Math]::Max(1, [int][Math]::Round($src.Height * $scale))

$bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawImage($src, 0, 0, $w, $h)
$g.Dispose()
$src.Dispose()

# Kenarlardan flood-fill ile parlak yeşil arka planı şeffaf yap
$visited = New-Object 'bool[,]' $w, $h
$queue = New-Object System.Collections.Generic.Queue[System.Drawing.Point]

function IsChromaGreen([System.Drawing.Color]$c) {
  # Yeşil kanalı kırmızı ve maviden belirgin yüksekse arka plan kabul et
  return ($c.G -gt 120 -and ($c.G - $c.R) -gt 45 -and ($c.G - $c.B) -gt 45)
}

for ($x = 0; $x -lt $w; $x++) {
  $queue.Enqueue([System.Drawing.Point]::new($x, 0))
  $queue.Enqueue([System.Drawing.Point]::new($x, $h - 1))
}
for ($y = 0; $y -lt $h; $y++) {
  $queue.Enqueue([System.Drawing.Point]::new(0, $y))
  $queue.Enqueue([System.Drawing.Point]::new($w - 1, $y))
}

while ($queue.Count -gt 0) {
  $pt = $queue.Dequeue()
  $x = $pt.X
  $y = $pt.Y
  if ($x -lt 0 -or $x -ge $w -or $y -lt 0 -or $y -ge $h) { continue }
  if ($visited[$x, $y]) { continue }
  $visited[$x, $y] = $true

  $c = $bmp.GetPixel($x, $y)
  if (IsChromaGreen $c) {
    $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
    $queue.Enqueue([System.Drawing.Point]::new($x + 1, $y))
    $queue.Enqueue([System.Drawing.Point]::new($x - 1, $y))
    $queue.Enqueue([System.Drawing.Point]::new($x, $y + 1))
    $queue.Enqueue([System.Drawing.Point]::new($x, $y - 1))
  }
}

# 1px kenar yeşil taşmasını (green spill) temizle ve içerik sınırını bul
$minX = $w; $minY = $h; $maxX = 0; $maxY = 0
for ($y = 0; $y -lt $h; $y++) {
  for ($x = 0; $x -lt $w; $x++) {
    $c = $bmp.GetPixel($x, $y)
    if ($c.A -gt 0) {
      if ($c.G -gt $c.R + 25 -and $c.G -gt $c.B + 25) {
        # Kenar yeşil yansımasını nötrle
        $avg = [int](($c.R + $c.B) / 2)
        if ($c.G -gt 140 -and $avg -lt 90) {
          $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
          continue
        } else {
          $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($c.A, $c.R, [Math]::Min($c.G, $avg + 15), $c.B))
        }
      }
      if ($x -lt $minX) { $minX = $x }
      if ($y -lt $minY) { $minY = $y }
      if ($x -gt $maxX) { $maxX = $x }
      if ($y -gt $maxY) { $maxY = $y }
    }
  }
}

if ($maxX -gt $minX -and $maxY -gt $minY) {
  $pad = 4
  $cx = [Math]::Max(0, $minX - $pad)
  $cy = [Math]::Max(0, $minY - $pad)
  $cw = [Math]::Min($w - $cx, ($maxX - $minX + 1) + $pad * 2)
  $ch = [Math]::Min($h - $cy, ($maxY - $minY + 1) + $pad * 2)
  $rect = New-Object System.Drawing.Rectangle($cx, $cy, $cw, $ch)
  $cropped = $bmp.Clone($rect, $bmp.PixelFormat)
  $dir = Split-Path -Parent $OutputPath
  if (!(Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  $cropped.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $cropped.Dispose()
} else {
  $bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
}
$bmp.Dispose()
Write-Output "Saved transparent sprite: $OutputPath"
