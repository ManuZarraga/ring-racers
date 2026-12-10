param([Parameter(Mandatory)][string]$Workbook)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.IO.Compression.FileSystem
$file = (Resolve-Path -LiteralPath $Workbook).Path
$zip = [IO.Compression.ZipFile]::OpenRead($file)

function Read-Xml([string]$Path) {
  $part = $zip.GetEntry($Path)
  if (!$part) { return }
  $reader = [IO.StreamReader]::new($part.Open())
  try { [xml]$reader.ReadToEnd() } finally { $reader.Dispose() }
}

function Select-Nodes($Document, [string]$Name) {
  if ($Document) { $Document.SelectNodes(".//*[local-name()='$Name']") }
}

function Read-Relationships([string]$Path) {
  $parsed = @{}
  foreach ($link in Select-Nodes (Read-Xml $Path) 'Relationship') {
    $parsed[$link.Id] = $link.Target
  }
  $parsed
}

$relationshipNamespace = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
try {
  $strings = @(Select-Nodes (Read-Xml 'xl/sharedStrings.xml') 'si' | ForEach-Object {
    (Select-Nodes $_ 't' | ForEach-Object InnerText) -join ''
  })
  $bookRelationships = Read-Relationships 'xl/_rels/workbook.xml.rels'
  $sheets = [ordered]@{}
  foreach ($sheet in Select-Nodes (Read-Xml 'xl/workbook.xml') 'sheet') {
    $target = $bookRelationships[$sheet.GetAttribute('id', $relationshipNamespace)]
    $document = Read-Xml "xl/$target"
    $cells = [ordered]@{}
    foreach ($cell in Select-Nodes $document 'c') {
      if ($null -eq $cell.v -and $null -eq $cell.is) { continue }
      $cells[$cell.r] = switch ($cell.t) {
        's' { $strings[[int]$cell.v] }
        'inlineStr' { (Select-Nodes $cell 't' | ForEach-Object InnerText) -join '' }
        'str' { $cell.v }
        'e' { throw "Error de Excel en $($sheet.name)!$($cell.r): $($cell.v)" }
        'b' { $cell.v -eq '1' }
        default { [double]::Parse($cell.v, [Globalization.CultureInfo]::InvariantCulture) }
      }
    }
    $pictures = @()
    $drawingRef = $document.SelectSingleNode("//*[local-name()='drawing']")
    if ($drawingRef) {
      $sheetRelationships = Read-Relationships "xl/worksheets/_rels/$($target.Split('/')[-1]).rels"
      $drawingPart = $sheetRelationships[$drawingRef.GetAttribute('id', $relationshipNamespace)].Replace('../', 'xl/')
      $drawing = Read-Xml $drawingPart
      $drawingRelationships = Read-Relationships "xl/drawings/_rels/$($drawingPart.Split('/')[-1]).rels"
      $pictures = @(foreach ($picture in Select-Nodes $drawing 'pic') {
        $anchor = $picture.ParentNode.SelectSingleNode("./*[local-name()='from']")
        $image = $picture.SelectSingleNode(".//*[local-name()='blip']")
        $crop = $picture.SelectSingleNode(".//*[local-name()='srcRect']")
        $props = $picture.SelectSingleNode(".//*[local-name()='cNvPr']")
        [ordered]@{
          id = $props.id
          name = $props.name
          media = $drawingRelationships[$image.GetAttribute('embed', $relationshipNamespace)].Split('/')[-1]
          row = [int]$anchor.row + 1
          column = [int]$anchor.col + 1
          x = [int]$anchor.colOff
          y = [int]$anchor.rowOff
          crop = @([int]$crop.l, [int]$crop.t, [int]$crop.r, [int]$crop.b)
        }
      })
    }
    $sheets[$sheet.name] = @{ cells = $cells; pictures = $pictures }
  }
  @{ sha256 = (Get-FileHash -LiteralPath $file).Hash.ToLowerInvariant(); sheets = $sheets } |
    ConvertTo-Json -Depth 12 -Compress
} finally {
  $zip.Dispose()
}
