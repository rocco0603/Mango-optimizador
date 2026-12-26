# Mango Optimizador - Windows PowerShell 5.1
# MANGO_PROFILE
$ErrorActionPreference = 'Stop'
$allowed = @('cleanup','gaming','visual','energy','storage')
function Assert-LocalAdmin {
    if ($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.Major -ne 5) { throw 'Abri con Windows PowerShell 5.1.' }
    $os = Get-CimInstance Win32_OperatingSystem
    if ($os.ProductType -ne 1 -or [int]$os.BuildNumber -lt 10240) { throw 'Solo Windows 10/11 de escritorio.' }
    $principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
    if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Se requieren permisos de administrador. No se elevara automaticamente.' }
}
function New-MangoCheckpoint {
    $name = 'Mango-' + [guid]::NewGuid().ToString('N').Substring(0,16)
    Checkpoint-Computer -Description $name -RestorePointType 'MODIFY_SETTINGS' -ErrorAction Stop
    $point = @(Get-ComputerRestorePoint -ErrorAction Stop | Where-Object { $_.Description -eq $name })
    if ($point.Count -ne 1) { throw 'Windows no creo un punto NUEVO (puede existir el limite de 24 horas). No se aplicara ningun cambio.' }
    Write-Host ('Punto de restauracion verificado: ' + $point[0].SequenceNumber)
}
function Set-Dword([string]$path,[string]$name,[int]$value) {
    if (-not (Test-Path -LiteralPath $path)) { New-Item -Path $path -Force | Out-Null }
    New-ItemProperty -LiteralPath $path -Name $name -Value $value -PropertyType DWord -Force | Out-Null
    if ((Get-ItemProperty -LiteralPath $path -Name $name).$name -ne $value) { throw "No se verifico $name." }
}
function Save-RegistryState([string]$path,[string]$name) {
    $present=$false; $value=$null; $kind=$null
    if (Test-Path -LiteralPath $path) {
        $key=Get-Item -LiteralPath $path
        if ($key.GetValueNames() -contains $name) { $present=$true; $value=$key.GetValue($name); $kind=[string]$key.GetValueKind($name) }
    }
    return [pscustomobject]@{path=$path;name=$name;present=$present;value=$value;kind=$kind}
}
function Get-PowerPlan {
    $output = & "$env:SystemRoot\System32\powercfg.exe" /getactivescheme
    if ($LASTEXITCODE -ne 0 -or ($output -join ' ') -notmatch '[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}') { throw 'No se pudo leer plan de energia.' }
    return $Matches[0]
}
function Enable-HighPerformance {
    $types=@(Get-CimInstance Win32_SystemEnclosure | ForEach-Object {$_.ChassisTypes})
    if (@(Get-CimInstance Win32_Battery).Count -gt 0 -or $types.Count -eq 0 -or @($types | Where-Object {$_ -notin @(3,4,5,6,7,15,16,17,24,35,36)}).Count -gt 0) { throw 'Solo se aplica Alto rendimiento a equipos de escritorio confirmados.' }
    $high='8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
    $plans=& "$env:SystemRoot\System32\powercfg.exe" /list
    if ($LASTEXITCODE -ne 0 -or ($plans -join ' ') -notmatch $high) { throw 'Alto rendimiento no esta disponible.' }
    & "$env:SystemRoot\System32\powercfg.exe" /setactive $high
    if ($LASTEXITCODE -ne 0 -or (Get-PowerPlan) -ne $high) { throw 'No se verifico el plan de energia.' }
}
function Get-SafeTemp {
    $expected=[IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Temp')).TrimEnd('\')
    $actual=[IO.Path]::GetFullPath($env:TEMP).TrimEnd('\')
    if ($actual -ine $expected) { throw 'No se usa el temporal estandar; omitido.' }
    $item=Get-Item -LiteralPath $actual
    if (-not $item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Temporal no compatible.' }
    return $actual
}
function Clear-OldTemporaryFiles {
    $temp=Get-SafeTemp
    $limit=(Get-Date).AddDays(-7)
    $files=@(Get-ChildItem -LiteralPath $temp -File | Where-Object { $_.LastWriteTime -lt $limit -and -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) } | Select-Object -First 500)
    if ($files.Count -eq 0) { Write-Host 'No hay temporales antiguos compatibles.'; return }
    $bytes=($files | Measure-Object Length -Sum).Sum
    Write-Host ("Temporales: " + $files.Count + " (" + [Math]::Round($bytes/1MB,2) + " MB). Solo archivos directos; no carpetas.")
    $files | Select-Object Name,Length,LastWriteTime | Format-Table -AutoSize | Out-Host
    if ((Read-Host 'Escribi PAPELERA para enviarlos a la Papelera (recuperables; espacio liberado al vaciarla)') -cne 'PAPELERA') { Write-Host 'Limpieza omitida.'; return }
    Add-Type -AssemblyName Microsoft.VisualBasic
    $moved=0
    foreach($file in $files) {
        try {
            $fresh=Get-Item -LiteralPath $file.FullName
            if ($fresh.PSIsContainer -or $fresh.DirectoryName -ine $temp -or ($fresh.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $fresh.LastWriteTime -ge $limit) { continue }
            [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($fresh.FullName,[Microsoft.VisualBasic.FileIO.UIOption]::OnlyErrorDialogs,[Microsoft.VisualBasic.FileIO.RecycleOption]::SendToRecycleBin,[Microsoft.VisualBasic.FileIO.UICancelOption]::ThrowException)
            $moved++
        } catch { Write-Host ('Omitido: ' + $file.Name) }
    }
    Write-Host "Enviados a Papelera: $moved de $($files.Count)."
}
function Optimize-SystemStorage {
    $drive=$env:SystemDrive
    if ($drive -notmatch '^[A-Za-z]:$') { throw 'No se detecto una unidad de sistema compatible.' }
    $volume=Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$drive'"
    if (-not $volume -or $volume.DriveType -ne 3 -or $volume.FileSystem -notin @('NTFS','ReFS')) { throw 'La unidad del sistema no es una unidad fija compatible.' }
    Write-Host "Optimizando $drive con la operacion apropiada al medio. Puede tardar varios minutos."
    & "$env:SystemRoot\System32\defrag.exe" $drive /O /U
    if ($LASTEXITCODE -ne 0) { throw "Windows no confirmo la optimizacion de la unidad (codigo $LASTEXITCODE)." }
    Write-Host 'Optimizacion de almacenamiento completada por Windows.'
}
$settings=@{
    gaming=@(
        @('HKCU:\Software\Microsoft\GameBar','AutoGameModeEnabled',1),
        @('HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR','AppCaptureEnabled',0),
        @('HKCU:\System\GameConfigStore','GameDVR_Enabled',0)
    )
    visual=@(
        @('HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize','EnableTransparency',0),
        @('HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced','TaskbarAnimations',0)
    )
}
try {
    if (-not $MangoServices -or @($MangoServices | Where-Object {$_ -notin $allowed}).Count -gt 0) { throw 'Archivo sin seleccion valida. Genera uno desde Mango.' }
    Assert-LocalAdmin
    Write-Host ('Mango: ' + ($MangoServices -join ', '))
    Write-Host ('Perfil de Windows afectado: ' + [Security.Principal.WindowsIdentity]::GetCurrent().Name)
    Write-Host 'Gaming desactiva grabacion en segundo plano. Visual desactiva transparencia y animaciones de barra. Energia puede aumentar consumo y temperatura. Almacenamiento ejecuta mantenimiento de la unidad de Windows y puede tardar.'
    if ((Read-Host 'Escribi APLICAR para crear el punto de restauracion y ejecutar solo los modulos elegidos') -cne 'APLICAR') { throw 'Cancelado. Sin cambios.' }
    New-MangoCheckpoint
    $backup=@()
    foreach($module in $MangoServices) {
        if ($settings.ContainsKey($module)) { foreach($entry in $settings[$module]) { $backup+=Save-RegistryState $entry[0] $entry[1] } }
    }
    $power=$null
    if ($MangoServices -contains 'energy') { $power=Get-PowerPlan }
    $dir=Join-Path $env:LOCALAPPDATA ('MangoBackup-' + [guid]::NewGuid().ToString('N'))
    New-Item -ItemType Directory -Path $dir | Out-Null
    [ordered]@{registry=$backup;power=$power} | ConvertTo-Json -Depth 5 | Out-File -LiteralPath (Join-Path $dir 'configuracion-anterior.json') -Encoding UTF8 -NoClobber
    Write-Host "Copia de los valores anteriores: $dir"
    $failed=@()
    foreach($module in $MangoServices) {
        try {
            if ($settings.ContainsKey($module)) { foreach($entry in $settings[$module]) { Set-Dword $entry[0] $entry[1] $entry[2] } }
            elseif ($module -eq 'energy') { Enable-HighPerformance }
            elseif ($module -eq 'cleanup') { Clear-OldTemporaryFiles }
            elseif ($module -eq 'storage') { Optimize-SystemStorage }
            Write-Host "Modulo finalizado: $module"
        } catch { $failed+=$module; Write-Host ("Modulo no completado ($module): " + $_.Exception.Message) -ForegroundColor Yellow }
    }
    if ($failed.Count) { Write-Host ('Modulos incompletos: ' + ($failed -join ', ')) }
    Write-Host 'Algunos cambios necesitan cerrar sesion o reiniciar. Para revertir configuracion, usa Restaurar sistema con el punto Mango. Temporales: recuperalos de la Papelera.'
} catch { Write-Host ('Mango: ' + $_.Exception.Message) -ForegroundColor Yellow }
Read-Host 'Enter para cerrar' | Out-Null
