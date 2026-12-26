param(
  [string]$Handle = "",
  [string]$Config = "config.json",
  [string]$Steps = "1,2,3,4,5,7",
  [int]$Target = 0,
  [string]$Proxy = ""
)
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"
$extra = @("--config", $Config, "--steps", $Steps)
if ($Handle) { $extra += @("--handle", $Handle) }
if ($Target -gt 0) { $extra += @("--target", "$Target") }
if ($Proxy -ne "") { $extra += @("--proxy", $Proxy) }
python scripts/run_all.py @extra
