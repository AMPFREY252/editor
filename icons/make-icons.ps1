# Generates Stratenet Docs PWA icons (blue->purple gradient with white "S")
# Stratenetcomputing and Digital Media | Tel/WhatsApp: 0773252005
Add-Type -AssemblyName System.Drawing

function New-Icon {
    param([int]$size, [string]$path)
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAlias

    $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
    $c1 = [System.Drawing.Color]::FromArgb(255, 37, 99, 235)
    $c2 = [System.Drawing.Color]::FromArgb(255, 124, 58, 237)
    $brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, 45.0)
    $g.FillRectangle($brush, $rect)

    $fontSize = [float]($size * 0.58)
    $font = New-Object System.Drawing.Font('Arial', $fontSize, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $sf = New-Object System.Drawing.StringFormat
    $sf.Alignment = [System.Drawing.StringAlignment]::Center
    $sf.LineAlignment = [System.Drawing.StringAlignment]::Center
    $boxY = -0.02 * $size
    $box = New-Object System.Drawing.RectangleF(0.0, [float]$boxY, [float]$size, [float]$size)
    $g.DrawString('S', $font, [System.Drawing.Brushes]::White, $box, $sf)

    $g.Dispose()
    $brush.Dispose()
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Output ("saved " + $path)
}

New-Icon 512 'c:\Users\HomePC\Desktop\MY TOOL\icons\icon-512.png'
New-Icon 192 'c:\Users\HomePC\Desktop\MY TOOL\icons\icon-192.png'
Get-ChildItem 'c:\Users\HomePC\Desktop\MY TOOL\icons' | Select-Object Name, Length | Format-Table -AutoSize | Out-String
