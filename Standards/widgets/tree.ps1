param(
    [string]$Path = ".",
    [string[]]$Exclude = @('.git', '.vs', '.idea', 'bin', 'obj', 'node_modules', 'packages', '.vscode'),
    [int]$MaxDepth = 0,
    [string]$SaveTo = ""
)

$Path   = $Path.Trim().Trim('"').TrimEnd('\')
$SaveTo = $SaveTo.Trim().Trim('"')
if ([string]::IsNullOrWhiteSpace($Path)) { $Path = "." }

$C_DIR   = "Blue"
$C_FILE  = "Gray"
$C_EXT   = "Yellow"
$C_ICON  = "Cyan"
$C_INFO  = "DarkCyan"
$C_TOTAL = "Green"
$C_SAVE  = "Yellow"
$C_TREE  = "DarkGray"

# Буфер для файла (без ANSI-цветов)
$script:Report = New-Object System.Collections.Generic.List[string]

function Add-Line {
    param([string]$Plain, [string]$Prefix = "", [string]$Branch = "", [string]$Icon = "",
          [string]$Name = "", [string]$Ext = "", [string]$Size = "", [string]$Color = "")
    # в консоль — с цветами
    if ($Color) {
        if ($Branch) { Write-Host ($Prefix + $Branch) -NoNewline -ForegroundColor $C_TREE }
        if ($Icon)   { Write-Host ($Icon + " ")    -NoNewline -ForegroundColor $C_ICON }
        Write-Host ($Name + $Ext + $Size) -ForegroundColor $Color
    } else {
        Write-Host $Plain
    }
    # в файл — чистая строка
    $script:Report.Add($Plain) | Out-Null
}

function Get-Icon($item) {
    if ($item.PSIsContainer) { return "[D]" }
    switch ($item.Extension.ToLower()) {
        ".ps1"    { return "[>]" }
        ".bat"    { return "[>]" }
        ".cmd"    { return "[>]" }
        ".cs"     { return "[#]" }
        ".js"     { return "[J]" }
        ".ts"     { return "[T]" }
        ".json"   { return "[{}]" }
        ".xml"    { return "[<]" }
        ".md"     { return "[M]" }
        ".txt"    { return "[t]" }
        ".png"    { return "[i]" }
        ".jpg"    { return "[i]" }
        ".jpeg"   { return "[i]" }
        ".gif"    { return "[i]" }
        ".svg"    { return "[i]" }
        ".csproj" { return "[P]" }
        ".sln"    { return "[S]" }
        ".exe"    { return "[X]" }
        ".dll"    { return "[L]" }
        ".zip"    { return "[Z]" }
        ".7z"     { return "[Z]" }
        ".rar"    { return "[Z]" }
        default   { return "[-]" }
    }
}

function Format-Size($bytes) {
    if ($null -eq $bytes) { return "0 B" }
    if ($bytes -lt 1KB) { return "$bytes B" }
    if ($bytes -lt 1MB) { return "{0:N1} KB" -f ($bytes/1KB) }
    if ($bytes -lt 1GB) { return "{0:N1} MB" -f ($bytes/1MB) }
    return "{0:N2} GB" -f ($bytes/1GB)
}

function Show-Tree {
    param([string]$Dir, [string]$Prefix = "", [int]$Depth = 0)

    if ($MaxDepth -gt 0 -and $Depth -ge $MaxDepth) { return }

    $items = Get-ChildItem -LiteralPath $Dir -Force -ErrorAction SilentlyContinue |
             Where-Object { $Exclude -notcontains $_.Name } |
             Sort-Object @{Expression={!$_.PSIsContainer}}, Name

    $count = @($items).Count
    for ($i = 0; $i -lt $count; $i++) {
        $item    = $items[$i]
        $isLast  = ($i -eq $count - 1)
        $branch  = if ($isLast) { "+-- " } else { "|-- " }
        $newPref = $Prefix + $(if ($isLast) { "    " } else { "|   " } )
        $icon    = Get-Icon $item

        if ($item.PSIsContainer) {
            $plain = "{0}{1}{2} {3}" -f $Prefix, $branch, $icon, $item.Name
            Add-Line -Plain $plain -Prefix $Prefix -Branch $branch -Icon $icon -Name $item.Name -Color $C_DIR
            Show-Tree -Dir $item.FullName -Prefix $newPref -Depth ($Depth + 1)
        }
        else {
            $size = Format-Size $item.Length
            $ext  = $item.Extension
            $name = $item.BaseName
            $plain = "{0}{1}{2} {3}{4}  ({5})" -f $Prefix, $branch, $icon, $name, $ext, $size

            if ($branch) { Write-Host ($Prefix + $branch) -NoNewline -ForegroundColor $C_TREE }
            Write-Host ($icon + " ") -NoNewline -ForegroundColor $C_ICON
            Write-Host $name -NoNewline -ForegroundColor $C_FILE
            Write-Host $ext   -NoNewline -ForegroundColor $C_EXT
            Write-Host ("  ({0})" -f $size) -ForegroundColor DarkGray

            $script:Report.Add($plain) | Out-Null
        }
    }
}

function Get-Stats {
    param([string]$Dir)
    $all = Get-ChildItem -LiteralPath $Dir -Recurse -Force -ErrorAction SilentlyContinue |
           Where-Object { $Exclude -notcontains $_.Name }
    $files = @($all | Where-Object { -not $_.PSIsContainer })
    [PSCustomObject]@{
        Dirs  = @($all | Where-Object { $_.PSIsContainer }).Count
        Files = $files.Count
        Size  = ($files | Measure-Object -Property Length -Sum).Sum
    }
}

# ---------- Вывод ----------
$root = (Resolve-Path -LiteralPath $Path).Path

$header1 = "=" * 70
$header2 = "  TREE: $root"
$header3 = "=" * 70

Write-Host ""
Write-Host $header1 -ForegroundColor $C_INFO
Write-Host "  TREE: " -NoNewline -ForegroundColor $C_INFO
Write-Host $root -ForegroundColor White
Write-Host $header3 -ForegroundColor $C_INFO
Write-Host ""

$script:Report.Add($header1)
$script:Report.Add($header2)
$script:Report.Add($header3)
$script:Report.Add("")

$rootLine = "[D] " + (Split-Path $root -Leaf)
Write-Host "[D] " -NoNewline -ForegroundColor $C_ICON
Write-Host (Split-Path $root -Leaf) -ForegroundColor $C_DIR
$script:Report.Add($rootLine)

Show-Tree -Dir $root

Write-Host ""
$script:Report.Add("")

$stats = Get-Stats -Dir $root
$totalLine = "  TOTAL: {0} dirs, {1} files, size: {2}" -f $stats.Dirs, $stats.Files, (Format-Size $stats.Size)

Write-Host $header1 -ForegroundColor $C_INFO
Write-Host $totalLine -ForegroundColor $C_TOTAL
Write-Host $header3 -ForegroundColor $C_INFO
Write-Host ""

$script:Report.Add($header1)
$script:Report.Add($totalLine)
$script:Report.Add($header3)

if ($SaveTo) {
    try {
        # UTF-8 с BOM — чтобы Блокнот корректно открыл
        $utf8bom = New-Object System.Text.UTF8Encoding $true
        [System.IO.File]::WriteAllLines($SaveTo, $script:Report, $utf8bom)
        Write-Host "Saved to: $SaveTo" -ForegroundColor $C_SAVE
    } catch {
        Write-Host "Save error: $($_.Exception.Message)" -ForegroundColor Red
    }
}
