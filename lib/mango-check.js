import {AUTOMATED_SERVICES} from "./automated-services.js";

// Intentionally read-only. The only write is the final, explicit clipboard export.
// Keep the checked settings synchronized with public/tools/mango-windows.ps1.
export const CHECK_COMMAND=String.raw`& {
 $ErrorActionPreference='Stop'
 function Read-MangoValue($path,$name,$expected) {
  try {
   $key=Get-Item -LiteralPath $path
   if ($key.GetValueNames() -notcontains $name) { return 'unknown' }
   if ([string]$key.GetValueKind($name) -ne 'DWord') { return 'different' }
   if ($key.GetValue($name) -eq $expected) { return 'match' }
   return 'different'
  } catch { return 'unknown' }
 }
 $report=@{mangoCheck=1;windows='unknown';checks=@{}}
 try {
  $os=Get-CimInstance Win32_OperatingSystem
  $build=[int]$os.BuildNumber
  if ($os.ProductType -ne 1 -or $build -lt 10240) {$report.windows='unsupported'}
  elseif ($build -ge 22000) {$report.windows='windows11'} else {$report.windows='windows10'}
 } catch {}
 $report.checks.gaming=@(
  (Read-MangoValue 'HKCU:\Software\Microsoft\GameBar' 'AutoGameModeEnabled' 1)
  (Read-MangoValue 'HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR' 'AppCaptureEnabled' 0)
  (Read-MangoValue 'HKCU:\System\GameConfigStore' 'GameDVR_Enabled' 0)
 )
 $report.checks.visual=@(
  (Read-MangoValue 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' 'EnableTransparency' 0)
  (Read-MangoValue 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced' 'TaskbarAnimations' 0)
 )
 $report.checks.energy='unknown'
 try {
  $types=@(Get-CimInstance Win32_SystemEnclosure | ForEach-Object {$_.ChassisTypes})
  if (@(Get-CimInstance Win32_Battery).Count -gt 0 -or $types.Count -eq 0 -or @($types | Where-Object {$_ -notin @(3,4,5,6,7,15,16,17,24,35,36)}).Count -gt 0) {
   $report.checks.energy='notApplicable'
  } else {
   $high='8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
   $plans=& "$env:SystemRoot\System32\powercfg.exe" /list
   if ($LASTEXITCODE -eq 0) {
    if (($plans -join ' ') -notmatch $high) {$report.checks.energy='notApplicable'}
    else {
     $active=& "$env:SystemRoot\System32\powercfg.exe" /getactivescheme
     if ($LASTEXITCODE -eq 0 -and ($active -join ' ') -match '[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}') {
      if (($active -join ' ') -match $high) {$report.checks.energy='match'} else {$report.checks.energy='different'}
     }
    }
   }
  }
 } catch {}
 $report.checks.cleanup=@{status='unknown'}
 try {
  $expected=[IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Temp')).TrimEnd('\')
  $temp=[IO.Path]::GetFullPath($env:TEMP).TrimEnd('\')
  $item=Get-Item -LiteralPath $temp
  if ($temp -ine $expected -or -not $item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
   $report.checks.cleanup=@{status='notApplicable'}
  } else {
   $limit=(Get-Date).AddDays(-7)
   $files=@(Get-ChildItem -LiteralPath $temp -File | Where-Object {$_.LastWriteTime -lt $limit -and -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint)} | Select-Object -First 500)
   $bytes=[long](($files | Measure-Object Length -Sum).Sum)
   $report.checks.cleanup=@{status='checked';files=$files.Count;bytes=$bytes}
  }
 } catch {}
 $report.checks.storage='unknown'
 try {
  $drive=$env:SystemDrive
  if ($drive -match '^[A-Za-z]:$') {
   $volume=Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$drive'"
   if ($volume) {
    if ($volume.DriveType -eq 3 -and $volume.FileSystem -in @('NTFS','ReFS')) {$report.checks.storage='compatible'}
    else {$report.checks.storage='notApplicable'}
   }
  }
 } catch {}
 $report | ConvertTo-Json -Depth 5 -Compress | Set-Clipboard
 Write-Host 'Mango: resultado copiado. Pegalo en la pagina.'
}`;

const dict=v=>v&&typeof v==="object"&&!Array.isArray(v);
const states=["match","different","unknown"];
function aggregate(values,length){
 if(!Array.isArray(values)||values.length!==length||values.some(v=>!states.includes(v)))return "unknown";
 if(values.includes("different"))return "different";
 return values.every(v=>v==="match")?"match":"unknown";
}
export function parseMangoCheck(raw){
 if(typeof raw!=="string"||raw.length>12000)throw Error("El informe no tiene un formato válido.");
 let data;
 try{data=JSON.parse(raw.replace(/^\uFEFF/,""));}catch{throw Error("Pegá el resultado completo del diagnóstico.");}
 if(!dict(data)||data.mangoCheck!==1||!dict(data.checks))throw Error("El resultado no corresponde a Mango Check.");
 const c=data.checks;
 const windows=["windows10","windows11","unsupported","unknown"].includes(data.windows)?data.windows:"unknown";
 const cleanup=dict(c.cleanup)?c.cleanup:{};
 let fileCount=null,bytes=null,cleanupStatus="unknown";
 if(cleanup.status==="notApplicable")cleanupStatus="notApplicable";
 if(cleanup.status==="checked"&&Number.isInteger(cleanup.files)&&cleanup.files>=0&&cleanup.files<=500&&Number.isSafeInteger(cleanup.bytes)&&cleanup.bytes>=0&&(cleanup.files>0||cleanup.bytes===0)){
  fileCount=cleanup.files;bytes=cleanup.bytes;cleanupStatus=fileCount?"candidates":"none";
 }
 const statuses={
  gaming:aggregate(c.gaming,3),
  visual:aggregate(c.visual,2),
  energy:[...states,"notApplicable"].includes(c.energy)?c.energy:"unknown",
  cleanup:cleanupStatus,
  storage:["compatible","notApplicable","unknown"].includes(c.storage)?c.storage:"unknown"
 };
 return {windows,results:AUTOMATED_SERVICES.map(s=>({id:s.id,name:s.name,status:windows==="unsupported"?"notApplicable":statuses[s.id],...(s.id==="cleanup"&&windows!=="unsupported"?{fileCount,bytes}:{})}))};
}
