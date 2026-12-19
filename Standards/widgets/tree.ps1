param(
    [string]$Path = ".",
    [string[]]$Exclude = @('.git', '.vs', '.idea', 'bin', 'obj', 'node_modules', 'packages', '.vscode'),
    [int]$MaxDepth = 0,
    [string]$SaveTo = ""
)

# Каталог виджетов — дерево: <раздел>/<подраздел>/<id>/widget.json.
# Скрипт печатает фактическое дерево папок, сводку по разделам и проверяет id
# на дубли. Отчёт — UTF-8 без BOM (данные); сам .ps1 хранится с BOM (PS 5.1).

$Path   = $Path.Trim().Trim('"').TrimEnd('\')
$SaveTo = $SaveTo.Trim().Trim('"')
if ([string]::IsNullOrWhiteSpace($Path)) { $Path = "." }
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch { }

$script:Report = New-Object System.Collections.Generic.List[string]
$script:ExcludedNames = $Exclude

function Add-ReportLine {
    param([string]$Text = "")
    $script:Report.Add($Text) | Out-Null
    Write-Host $Text
}

function Format-Size {
    param($Bytes)
    if ($null -eq $Bytes) { return "0 B" }
    if ($Bytes -lt 1KB) { return "$Bytes B" }
    if ($Bytes -lt 1MB) { return ("{0:N1} KB" -f ($Bytes / 1KB)) }
    if ($Bytes -lt 1GB) { return ("{0:N1} MB" -f ($Bytes / 1MB)) }
    return ("{0:N2} GB" -f ($Bytes / 1GB))
}

function Get-TreeItems {
    param([string]$Dir)
    $items = Get-ChildItem -LiteralPath $Dir -Force -ErrorAction SilentlyContinue |
        Where-Object { $script:ExcludedNames -notcontains $_.Name }
    return @($items | Sort-Object @{Expression={!$_.PSIsContainer}}, Name)
}

function Write-Tree {
    param([string]$Dir, [string]$Prefix = "", [int]$Depth = 0)
    if ($MaxDepth -gt 0 -and $Depth -ge $MaxDepth) { return }
    $items = Get-TreeItems -Dir $Dir
    $count = @($items).Count
    for ($i = 0; $i -lt $count; $i++) {
        $item = $items[$i]
        $isLast = ($i -eq $count - 1)
        $branch = if ($isLast) { "+-- " } else { "|-- " }
        $newPref = $Prefix + $(if ($isLast) { "    " } else { "|   " })
        if ($item.PSIsContainer) {
            Add-ReportLine ("{0}{1}[D] {2}" -f $Prefix, $branch, $item.Name)
            Write-Tree -Dir $item.FullName -Prefix $newPref -Depth ($Depth + 1)
        }
        else {
            Add-ReportLine ("{0}{1}[-] {2}{3}  ({4})" -f $Prefix, $branch, $item.BaseName, $item.Extension, (Format-Size $item.Length))
        }
    }
}

function Get-NodeOrder {
    param([string]$Dir)
    $meta = Join-Path $Dir "_meta.json"
    if (Test-Path -LiteralPath $meta) {
        try {
            $m = [System.IO.File]::ReadAllText($meta, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
            if ($null -ne $m.order) { return [int]$m.order }
        } catch { }
    }
    return 1000
}

function Get-ChildDirs {
    param([string]$Dir)
    return @(Get-ChildItem -LiteralPath $Dir -Directory -Force -ErrorAction SilentlyContinue |
        Where-Object { $script:ExcludedNames -notcontains $_.Name -and -not $_.Name.StartsWith('_') -and -not $_.Name.StartsWith('.') })
}

function Get-WidgetCount {
    param([string]$Dir)
    if (Test-Path -LiteralPath (Join-Path $Dir "widget.json")) { return 1 }
    $sum = 0
    foreach ($child in (Get-ChildDirs -Dir $Dir)) { $sum += (Get-WidgetCount -Dir $child.FullName) }
    return $sum
}

function Get-WidgetRows {
    param([string]$Root)
    $rows = New-Object System.Collections.Generic.List[object]
    $files = Get-ChildItem -LiteralPath $Root -Recurse -File -Force -Filter "widget.json" -ErrorAction SilentlyContinue
    foreach ($file in $files) {
        $rel = $file.FullName.Substring($Root.Length).TrimStart('\')
        $id = ""
        $name = ""
        $status = ""
        try {
            $j = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8) | ConvertFrom-Json
            $id = [string]$j.id
            $name = [string]$j.name
            $status = [string]$j.status
        } catch { }
        $rows.Add((New-Object psobject -Property @{ Id = $id; Name = $name; Status = $status; Rel = $rel })) | Out-Null
    }
    return $rows
}

# ---------- Вывод ----------
$root = (Resolve-Path -LiteralPath $Path).Path

$widgets = Get-WidgetRows -Root $root
$byId = @($widgets | Where-Object { $_.Id -ne "" } | Group-Object Id)
$duplicates = @($byId | Where-Object { $_.Count -gt 1 })
$noId = @($widgets | Where-Object { $_.Id -eq "" })
$allFiles = @(Get-ChildItem -LiteralPath $root -Recurse -File -Force -ErrorAction SilentlyContinue |
    Where-Object { $script:ExcludedNames -notcontains $_.Name })
$totalSize = ($allFiles | Measure-Object -Property Length -Sum).Sum
$catDirs = @(Get-ChildDirs -Dir $root | Sort-Object @{Expression={Get-NodeOrder -Dir $_.FullName}}, Name)

$header = "=" * 70
Add-ReportLine $header
Add-ReportLine ("  WIDGET CATALOG: " + $root)
Add-ReportLine $header
Add-ReportLine ("  WIDGETS: {0}   CATEGORIES: {1}   FILES: {2}   SIZE: {3}" -f $widgets.Count, $catDirs.Count, $allFiles.Count, (Format-Size $totalSize))
if ($duplicates.Count -eq 0) {
    Add-ReportLine ("  IDS: {0} unique, no duplicates" -f $byId.Count)
} else {
    Add-ReportLine ("  IDS: DUPLICATES FOUND: {0}" -f (($duplicates | ForEach-Object { $_.Name + " (" + $_.Count + ")" }) -join "; "))
}
if ($noId.Count -gt 0) { Add-ReportLine ("  WARN: widget.json without id: {0}" -f $noId.Count) }
Add-ReportLine $header
Add-ReportLine ""
Add-ReportLine ("[D] " + (Split-Path $root -Leaf))
Write-Tree -Dir $root
Add-ReportLine ""
Add-ReportLine $header
Add-ReportLine "  CATEGORY COUNTS"
foreach ($cat in $catDirs) {
    Add-ReportLine ("  {0} - {1}" -f $cat.Name, (Get-WidgetCount -Dir $cat.FullName))
    foreach ($sub in (Get-ChildDirs -Dir $cat.FullName | Sort-Object @{Expression={Get-NodeOrder -Dir $_.FullName}}, Name)) {
        if (Test-Path -LiteralPath (Join-Path $sub.FullName "widget.json")) { continue }
        $n = Get-WidgetCount -Dir $sub.FullName
        if ($n -gt 0) { Add-ReportLine ("      {0} - {1}" -f $sub.Name, $n) }
    }
}
Add-ReportLine $header

if ($SaveTo) {
    try {
        # Данные — UTF-8 без BOM: отчёт читают инструменты и человек.
        $utf8 = New-Object System.Text.UTF8Encoding $false
        [System.IO.File]::WriteAllLines($SaveTo, $script:Report, $utf8)
        Write-Host "Saved to: $SaveTo"
    } catch {
        Write-Host "Save error: $($_.Exception.Message)"
    }
}

if ($duplicates.Count -gt 0 -or $noId.Count -gt 0) { exit 1 }
exit 0
