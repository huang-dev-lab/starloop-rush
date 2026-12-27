@echo off
setlocal
set "EDGE=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=C:\Program Files\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" (
  echo Microsoft Edge was not found.
  pause
  exit /b 1
)
set "PROFILE=%~dp0StarloopEdgeProfile"
if not exist "%PROFILE%" mkdir "%PROFILE%"
set "GAME=%~dp0StarloopRush.html"
if not exist "%GAME%" (
  echo Game HTML was not found.
  pause
  exit /b 1
)
set "SELF=%~f0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$raw=[IO.File]::ReadAllText($env:SELF); $m=[regex]::Match($raw,'(?s)#__PS_START__(.*?)#__PS_END__'); if ($m.Success) { Invoke-Expression $m.Groups[1].Value }"
start "" "%EDGE%" --user-data-dir="%PROFILE%" --no-first-run --no-default-browser-check "%GAME%"
endlocal
exit /b 0
#__PS_START__
$GamePath = Join-Path (Split-Path -Parent $env:SELF) "StarloopRush.html"
$ManifestUrl = "https://huang-dev-lab.github.io/starloop-rush/ota/manifest.json"
$ManifestTimeoutSec = 5

$ErrorActionPreference = "Stop"
$tmp = $null
try {
  if (-not (Test-Path -LiteralPath $GamePath)) {
    Write-Host "Starloop Rush: game file not found, skipping update."
      }

  $localText = [System.IO.File]::ReadAllText($GamePath, [System.Text.Encoding]::UTF8)
  $localMatch = [regex]::Match($localText, '<meta name="starloop-version" content="([^"]+)">')
  if (-not $localMatch.Success) {
    Write-Host "Starloop Rush: no local version marker, skipping update."
      }
  $localVersion = [version]$localMatch.Groups[1].Value

  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $sep = if ($ManifestUrl.Contains("?")) { "&" } else { "?" }
  $manifestFetchUrl = $ManifestUrl + $sep + "t=" + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
  $response = Invoke-WebRequest -UseBasicParsing -Uri $manifestFetchUrl -TimeoutSec $ManifestTimeoutSec -Headers @{ "Cache-Control" = "no-cache" }
  $manifest = $response.Content | ConvertFrom-Json

  if ([string]$manifest.version -notmatch "^\d+\.\d+\.\d+$") { throw "bad version in manifest" }
  $remoteVersion = [version]$manifest.version
  if ($remoteVersion -le $localVersion) {
    Write-Host ("Starloop Rush: already up to date (v" + $localVersion + ").")
      }
  if (-not $manifest.sha256 -or -not $manifest.url) { throw "manifest missing url or sha256" }

  $target = [Uri]::new([Uri]$ManifestUrl, [string]$manifest.url).AbsoluteUri
  $hashPrefix = ([string]$manifest.sha256).Substring(0, [Math]::Min(12, ([string]$manifest.sha256).Length))
  $target += $(if ($target.Contains("?")) { "&" } else { "?" }) + "v=" + $manifest.version + "&h=" + $hashPrefix

  $tmp = $GamePath + ".update.tmp"
  if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Force }
  Invoke-WebRequest -UseBasicParsing -Uri $target -OutFile $tmp -TimeoutSec 60

  $size = (Get-Item -LiteralPath $tmp).Length
  if ($manifest.size -and $size -ne [int64]$manifest.size) { throw ("size mismatch: " + $size) }
  $hash = (Get-FileHash -LiteralPath $tmp -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($hash -ne ([string]$manifest.sha256).ToLowerInvariant()) { throw "SHA-256 mismatch" }

  $newText = [System.IO.File]::ReadAllText($tmp, [System.Text.Encoding]::UTF8)
  $versionMarker = 'name="starloop-version" content="' + [string]$manifest.version + '"'
  if (-not $newText.StartsWith("<!DOCTYPE html>") -or -not $newText.Contains($versionMarker)) {
    throw "downloaded HTML is missing the expected version marker"
  }

  $backup = $GamePath + ".bak"
  Copy-Item -LiteralPath $GamePath -Destination $backup -Force
  Move-Item -LiteralPath $tmp -Destination $GamePath -Force
  $tmp = $null
  Write-Host ("Starloop Rush: updated v" + $localVersion + " -> v" + $manifest.version + ".")
} catch {
  Write-Host ("Starloop Rush: update skipped (" + $_.Exception.Message + "), using current version.")
  if ($tmp -and (Test-Path -LiteralPath $tmp)) {
    Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
  }
}
#__PS_END__
