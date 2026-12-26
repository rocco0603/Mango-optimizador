# Mango Optimizador - Windows PowerShell 5.1
# MANGO_PROFILE
$ErrorActionPreference = 'Stop'
$allowed = @('cleanup','gaming','visual','energy','storage')
function Assert-WindowsClient {
    if ($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.Major -ne 5) { throw 'Abri con Windows PowerShell 5.1.' }
    $os = Get-CimInstance Win32_OperatingSystem
    if ($os.ProductType -ne 1 -or [int]$os.BuildNumber -lt 10240) { throw 'Solo Windows 10/11 de escritorio.' }
}
function Assert-LocalAdmin {
    $principal = New-Object Security.Principal.WindowsPrincipal([Security.Principal.WindowsIdentity]::GetCurrent())
    if (-not $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Se requieren permisos de administrador. No se elevara automaticamente.' }
}
function New-MangoCheckpoint {
    $name = 'Mango-' + [guid]::NewGuid().ToString('N').Substring(0,16)
    Checkpoint-Computer -Description $name -RestorePointType 'MODIFY_SETTINGS' -ErrorAction Stop
    $point = @(Get-ComputerRestorePoint -ErrorAction Stop | Where-Object { $_.Description -eq $name })
    if ($point.Count -ne 1) { throw 'Windows no creo un punto NUEVO (puede existir el limite de 24 horas). No se aplicara ningun cambio.' }
    Write-Host ('Punto de restauracion verificado: ' + $point[0].SequenceNumber)
    return [int]$point[0].SequenceNumber
}
function Set-Dword([string]$path,[string]$name,[int]$value) {
    if (-not (Test-Path -LiteralPath $path)) { New-Item -Path $path -ErrorAction Stop | Out-Null }
    New-ItemProperty -LiteralPath $path -Name $name -Value $value -PropertyType DWord -Force | Out-Null
    if ((Get-ItemProperty -LiteralPath $path -Name $name).$name -ne $value) { throw "No se verifico $name." }
}
function Save-RegistryState([string]$path,[string]$name) {
    $present=$false; $value=$null; $kind=$null
    if (Test-Path -LiteralPath $path) {
        $key=Get-Item -LiteralPath $path
        if ($key.GetValueNames() -contains $name) { $present=$true; $kind=[string]$key.GetValueKind($name); if ($kind -eq 'DWord') { $value=$key.GetValue($name) } }
    }
    if ($present -and $kind -ne 'DWord') { $value=$null }
    return [pscustomobject]@{present=$present;value=$value;kind=$kind}
}
function Get-PowerPlan {
    $output = & "$env:SystemRoot\System32\powercfg.exe" /getactivescheme
    if ($LASTEXITCODE -ne 0 -or ($output -join ' ') -notmatch '[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}') { throw 'No se pudo leer plan de energia.' }
    return $Matches[0]
}
function Assert-HighPerformanceCompatible {
    $types=@(Get-CimInstance Win32_SystemEnclosure | ForEach-Object {$_.ChassisTypes})
    if (@(Get-CimInstance Win32_Battery).Count -gt 0 -or $types.Count -eq 0 -or @($types | Where-Object {$_ -notin @(3,4,5,6,7,15,16,17,24,35,36)}).Count -gt 0) { throw 'Solo se aplica Alto rendimiento a equipos de escritorio confirmados.' }
    $high='8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
    $plans=& "$env:SystemRoot\System32\powercfg.exe" /list
    if ($LASTEXITCODE -ne 0 -or ($plans -join ' ') -notmatch $high) { throw 'Alto rendimiento no esta disponible.' }
}
function Set-PowerPlan([string]$id) {
    if ($id -notmatch '^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$') { throw 'Plan invalido.' }
    $plans = & "$env:SystemRoot\System32\powercfg.exe" /list
    if ($LASTEXITCODE -ne 0 -or ($plans -join ' ') -notmatch [regex]::Escape($id)) { throw 'El plan anterior no esta disponible.' }
    & "$env:SystemRoot\System32\powercfg.exe" /setactive $id
    if ($LASTEXITCODE -ne 0 -or (Get-PowerPlan) -ne $id) { throw 'No se verifico el plan de energia.' }
}
function Get-SafeTemp {
    $expected=[IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Temp')).TrimEnd('\')
    $actual=[IO.Path]::GetFullPath($env:TEMP).TrimEnd('\')
    if ($actual -ine $expected) { throw 'No se usa el temporal estandar; omitido.' }
    $item=Get-Item -LiteralPath $actual
    if (-not $item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Temporal no compatible.' }
    return $actual
}
function Get-OldTemporaryFiles([string]$temp,[datetime]$limit) {
    $files=@(Get-ChildItem -LiteralPath $temp -File | Where-Object { $_.LastWriteTime -lt $limit -and -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint) } | Select-Object -First 500)
    return $files
}
function Clear-OldTemporaryFiles {
    $temp=Get-SafeTemp
    $limit=(Get-Date).AddDays(-7)
    $files=@(Get-OldTemporaryFiles $temp $limit)
    if ($files.Count -eq 0) { Write-Host 'No hay temporales antiguos compatibles.'; return 'no-needed' }
    $bytes=($files | Measure-Object Length -Sum).Sum
    Write-Host ("Temporales: " + $files.Count + " (" + [Math]::Round($bytes/1MB,2) + " MB). Solo archivos directos; no carpetas.")
    $files | Select-Object Name,Length,LastWriteTime | Format-Table -AutoSize | Out-Host
    if ((Read-Host 'Escribi PAPELERA para enviarlos a la Papelera (recuperables; espacio liberado al vaciarla)') -cne 'PAPELERA') { Write-Host 'Limpieza omitida.'; return 'skipped' }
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
    if ($moved -eq $files.Count) { return "completed" }
    return "partial"
}
function Get-CompatibleSystemDrive {
    $drive=$env:SystemDrive
    if ($drive -notmatch '^[A-Za-z]:$') { throw 'No se detecto una unidad de sistema compatible.' }
    $volume=Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$drive'"
    if (-not $volume -or $volume.DriveType -ne 3 -or $volume.FileSystem -notin @('NTFS','ReFS')) { throw 'La unidad del sistema no es una unidad fija compatible.' }
    return $drive
}
function Optimize-SystemStorage {
    $drive=Get-CompatibleSystemDrive
    Write-Host "Optimizando $drive con la operacion apropiada al medio. Puede tardar varios minutos."
    & "$env:SystemRoot\System32\defrag.exe" $drive /O /U
    if ($LASTEXITCODE -ne 0) { throw "Windows no confirmo la optimizacion de la unidad (codigo $LASTEXITCODE)." }
    Write-Host 'Optimizacion de almacenamiento completada por Windows.'
}

# Recovery only understands this fixed catalog. Journal content cannot specify a path or command.
$catalog = [ordered]@{
    'game-mode' = @{module='gaming';path='HKCU:\Software\Microsoft\GameBar';name='AutoGameModeEnabled';target=1}
    'capture' = @{module='gaming';path='HKCU:\Software\Microsoft\Windows\CurrentVersion\GameDVR';name='AppCaptureEnabled';target=0}
    'dvr' = @{module='gaming';path='HKCU:\System\GameConfigStore';name='GameDVR_Enabled';target=0}
    'transparency' = @{module='visual';path='HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize';name='EnableTransparency';target=0}
    'animations' = @{module='visual';path='HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced';name='TaskbarAnimations';target=0}
    'power' = @{module='energy';target='8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'}
}
function Test-MangoState($state,[string]$id) {
    if ($null -eq $state -or -not ($state.present -is [bool])) { return $false }
    if ($id -eq 'power') {
        return ($state.present -and $state.kind -ceq 'PowerPlan' -and $state.value -is [string] -and $state.value -match '^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$')
    }
    if (-not $state.present) { return ($null -eq $state.kind -and $null -eq $state.value) }
    # Only 0/1 DWORD values are known toggle configurations. Unexpected kinds/values are never overwritten.
    return ($state.kind -ceq 'DWord' -and ($state.value -is [int] -or $state.value -is [long]) -and $state.value -in @(0,1))
}
function Test-SameMangoState($left,$right,[string]$id) {
    if (-not (Test-MangoState $left $id) -or -not (Test-MangoState $right $id)) { return $false }
    return ($left.present -eq $right.present -and $left.kind -eq $right.kind -and $left.value -eq $right.value)
}
function Get-MangoTarget([string]$id) {
    if ($id -ceq 'power') { return [pscustomobject]@{present=$true;kind='PowerPlan';value=$catalog[$id].target} }
    return [pscustomobject]@{present=$true;kind='DWord';value=$catalog[$id].target}
}
function Read-MangoState([string]$id) {
    if ($id -ceq 'power') { return [pscustomobject]@{present=$true;kind='PowerPlan';value=(Get-PowerPlan)} }
    $spec=$catalog[$id]
    return Save-RegistryState $spec.path $spec.name
}
function Write-MangoState([string]$id,$state) {
    if ($id -cnotin @($catalog.Keys) -or -not (Test-MangoState $state $id)) { throw 'Ajuste no autorizado.' }
    if ($id -ceq 'power') { Set-PowerPlan $state.value; return }
    $spec=$catalog[$id]
    if ($state.present) { Set-Dword $spec.path $spec.name ([int]$state.value) }
    elseif (Test-Path -LiteralPath $spec.path) {
        # Restore absence of ONLY the tracked value; preserve the entire key and its other values.
        $key=Get-Item -LiteralPath $spec.path
        if ($key.GetValueNames() -contains $spec.name) { Remove-ItemProperty -LiteralPath $spec.path -Name $spec.name -ErrorAction Stop }
    }
    if (-not (Test-SameMangoState (Read-MangoState $id) $state $id)) { throw 'No se verifico la configuracion restaurada.' }
}
function Get-MangoUndoDecision($record,$current) {
    $id=[string]$record.id
    if ($id -cnotin @($catalog.Keys) -or -not (Test-MangoState $record.before $id)) { return 'invalid' }
    if ($record.status -cnotin @('applied','prepared','undo-prepared')) { return 'skip' }
    if (Test-SameMangoState $current $record.before $id) { return 'already' }
    if ($record.status -cne 'applied') { return 'uncertain' }
    if (Test-SameMangoState $current (Get-MangoTarget $id) $id) { return 'restore' }
    return 'conflict'
}
function Assert-MangoJournal($journal,[string]$owner,[string]$session) {
    if ($null -eq $journal -or $journal.schema -ne 2 -or $journal.owner -cne $owner -or $journal.session -cne $session) { throw 'Historial incompatible o de otro perfil.' }
    if ($journal.records -isnot [array] -or $journal.records.Count -gt $catalog.Count) { throw 'Historial invalido.' }
    $seen=@()
    foreach($record in $journal.records) {
        if ($record.id -isnot [string] -or $record.id -cnotin @($catalog.Keys) -or $seen -ccontains $record.id) { throw 'Ajuste no reconocido o repetido.' }
        if ($record.status -cnotin @('pending','applied','prepared','undo-prepared','restored','no-needed','skipped')) { throw 'Estado invalido.' }
        if ($record.status -cnotin @('pending','skipped') -and -not (Test-MangoState $record.before $record.id)) { throw 'Respaldo incompatible.' }
        $seen+= $record.id
    }
}
function Get-JournalPath([string]$session) {
    if ($session -cnotmatch '^[0-9a-f]{32}$') { throw 'Identificador de historial invalido.' }
    $folder=Join-Path $env:LOCALAPPDATA ('MangoBackup-' + $session)
    $item=Get-Item -LiteralPath $folder -ErrorAction Stop
    if (-not $item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'Carpeta de historial no compatible.' }
    $path=Join-Path $folder 'mango-journal.json'
    if (Test-Path -LiteralPath $path) {
        $file=Get-Item -LiteralPath $path -ErrorAction Stop
        if ($file.PSIsContainer -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $file.Length -gt 65536) { throw 'Archivo de historial no compatible.' }
    }
    return $path
}
function Save-MangoJournal($journal) {
    Assert-MangoJournal $journal $ownerSid $journal.session
    $path=Get-JournalPath $journal.session
    $temp=Join-Path (Split-Path -Parent $path) ('journal-' + [guid]::NewGuid().ToString('N') + '.tmp')
    $json=$journal | ConvertTo-Json -Depth 8
    # Do not proceed to a write unless its prior state is persisted.
    $bytes=[Text.Encoding]::UTF8.GetBytes($json)
    $stream=[IO.File]::Open($temp,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
    try { $stream.Write($bytes,0,$bytes.Length); $stream.Flush($true) } finally { $stream.Dispose() }
    if ([IO.File]::Exists($path)) {
        $previous=Join-Path (Split-Path -Parent $path) ('previous-' + [guid]::NewGuid().ToString('N') + '.json')
        [IO.File]::Replace($temp,$path,$previous)
    }
    else { [IO.File]::Move($temp,$path) }
}
function Read-MangoHistory {
    $folders=@(Get-ChildItem -LiteralPath $env:LOCALAPPDATA -Directory -Filter 'MangoBackup-*' | Where-Object { $_.Name -cmatch '^MangoBackup-[0-9a-f]{32}$' } | Sort-Object CreationTimeUtc -Descending)
    foreach($folder in $folders) {
        $session=$folder.Name.Substring(12)
        $path=Get-JournalPath $session
        if (-not (Test-Path -LiteralPath $path)) { continue } # Legacy backup; not granular.
        $journal=Get-Content -LiteralPath $path -Raw -Encoding UTF8 | ConvertFrom-Json
        Assert-MangoJournal $journal $ownerSid $session
        $journal
    }
}
function Invoke-MangoUndo {
    $history=@(Read-MangoHistory)
    $journal=$history | Where-Object { @($_.records | Where-Object {$_.status -cin @('applied','prepared','undo-prepared')}).Count -gt 0 } | Select-Object -First 1
    if (-not $journal) { Write-Host 'No hay ajustes pendientes en archivos Mango compatibles.'; return }
    Write-Host ('Perfil de Windows afectado: ' + [Security.Principal.WindowsIdentity]::GetCurrent().Name)
    Write-Host ('Ultima sesion pendiente: ' + $journal.createdUtc)
    foreach($record in $journal.records) { Write-Host ("  " + $catalog[$record.id].module + ' / ' + $record.id + ': ' + (Get-MangoStatusLabel $record.status)) }
    Write-Host 'Solo se revierten valores confirmados y que no fueron modificados despues. No se deshace mantenimiento del disco ni se recuperan temporales.'
    $choice=Read-Host 'Escribi TODO, GAMING, VISUAL o ENERGY para deshacer esa parte de la ultima sesion'
    if ($choice -cnotin @('TODO','GAMING','VISUAL','ENERGY')) { Write-Host 'Cancelado.'; return }
    foreach($record in $journal.records) {
        if ($choice -cne 'TODO' -and $catalog[$record.id].module -ne $choice) { continue }
        if ($record.status -cnotin @('applied','prepared','undo-prepared')) { continue }
        $current=Read-MangoState $record.id
        $decision=Get-MangoUndoDecision $record $current
        if ($decision -eq 'already') { $record.status='restored'; Save-MangoJournal $journal; Write-Host ($record.id + ': ya restaurado.'); continue }
        if ($decision -ne 'restore') { Write-Host ($record.id + ': omitido (' + $decision + '). No se sobrescribio.') -ForegroundColor Yellow; continue }
        $record.status='undo-prepared'; Save-MangoJournal $journal
        # Recheck after journaling before any mutation.
        if (-not (Test-SameMangoState (Read-MangoState $record.id) (Get-MangoTarget $record.id) $record.id)) { Write-Host ($record.id + ': cambio externo detectado. Omitido.') -ForegroundColor Yellow; continue }
        try {
            Write-MangoState $record.id $record.before
            $record.status='restored'
        } catch { Write-Host ($record.id + ': no se pudo verificar la restauracion. ' + $_.Exception.Message) -ForegroundColor Yellow }
        Save-MangoJournal $journal
        Write-Host ($record.id + ': ' + (Get-MangoStatusLabel $record.status))
    }
    Write-Host 'Si hay un conflicto o estado incierto, Mango no intenta forzar el cambio. Usa el punto de restauracion original si es necesario.'
}
function Assert-MangoSelection {
    if (-not $MangoServices -or @($MangoServices | Where-Object {$_ -cnotin $allowed}).Count -gt 0 -or @($MangoServices | Select-Object -Unique).Count -ne @($MangoServices).Count) { throw 'Archivo sin seleccion valida. Genera uno desde Mango.' }
}
function Get-MangoAnalysis {
    Assert-MangoSelection
    foreach($id in $catalog.Keys) {
        if ($MangoServices -cnotcontains $catalog[$id].module) { continue }
        try {
            $value=Read-MangoState $id
            if (-not (Test-MangoState $value $id)) { throw 'Valor no compatible.' }
            if (Test-SameMangoState $value (Get-MangoTarget $id) $id) { $status='no-needed' }
            else {
                if ($id -eq 'power') { Assert-HighPerformanceCompatible }
                $status='eligible'
            }
            [pscustomobject]@{module=$catalog[$id].module;id=$id;status=$status;detail=''}
        } catch { [pscustomobject]@{module=$catalog[$id].module;id=$id;status='skipped';detail=$_.Exception.Message} }
    }
    if ($MangoServices -ccontains 'cleanup') {
        try {
            $files=@(Get-OldTemporaryFiles (Get-SafeTemp) ((Get-Date).AddDays(-7)))
            $bytes=($files | Measure-Object Length -Sum).Sum
            [pscustomobject]@{module='cleanup';id='temporarios';status= $(if($files.Count){'eligible'}else{'no-needed'});detail=("$($files.Count) archivos directos elegibles; hasta " + [Math]::Round(($bytes/1MB),2) + " MB en la Papelera. No es espacio liberado todavia.")}
        } catch { [pscustomobject]@{module='cleanup';id='temporarios';status='skipped';detail=$_.Exception.Message} }
    }
    if ($MangoServices -ccontains 'storage') {
        try {
            $drive=Get-CompatibleSystemDrive
            [pscustomobject]@{module='storage';id='unidad';status='eligible';detail=($drive + ' compatible; no se comprobo si requiere mantenimiento.')}
        } catch { [pscustomobject]@{module='storage';id='unidad';status='skipped';detail=$_.Exception.Message} }
    }
}
function Show-MangoAnalysis {
    $results=@(Get-MangoAnalysis)
    Write-Host 'Analisis local de compatibilidad. No modifica Windows ni crea un punto de restauracion.'
    foreach($row in $results) { Write-Host ($row.module + ' / ' + $row.id + ': ' + (Get-MangoStatusLabel $row.status) + ' ' + $row.detail) }
    Write-Host 'Elegible significa compatible en esta revision, no una mejora garantizada. La creacion del punto nuevo se verifica al aplicar.'
}
function Invoke-MangoApply {
    Assert-MangoSelection
    Write-Host ('Perfil de Windows afectado: ' + [Security.Principal.WindowsIdentity]::GetCurrent().Name)
    Write-Host ('Modulos: ' + ($MangoServices -join ', '))
    Write-Host 'Gaming desactiva grabacion en segundo plano. Visual desactiva transparencia y animaciones de barra. Energia puede aumentar consumo y temperatura. Almacenamiento puede tardar.'
    if ((Read-Host 'Escribi APLICAR para confirmar') -cne 'APLICAR') { throw 'Cancelado. Sin cambios.' }
    $history=@(Read-MangoHistory)
    if (@($history | Where-Object { @($_.records | Where-Object {$_.status -cin @('prepared','undo-prepared')}).Count -gt 0 }).Count -gt 0) { throw 'Hay una operacion incierta anterior. Revisa DESHACER o el punto original antes de aplicar nuevos ajustes.' }
    $checkpoint=New-MangoCheckpoint
    $session=[guid]::NewGuid().ToString('N')
    $dir=Join-Path $env:LOCALAPPDATA ('MangoBackup-' + $session)
    New-Item -ItemType Directory -Path $dir -ErrorAction Stop | Out-Null
    $records=@()
    foreach($id in $catalog.Keys) {
        if ($MangoServices -ccontains $catalog[$id].module) { $records+= [pscustomobject]@{id=$id;before=$null;status='pending'} }
    }
    $journal=[pscustomobject]@{schema=2;owner=$ownerSid;session=$session;createdUtc=[DateTime]::UtcNow.ToString('o');checkpoint=$checkpoint;records=$records;maintenance=@()}
    Save-MangoJournal $journal
    foreach($record in $journal.records) {
        $id=$record.id
        try {
            $before=Read-MangoState $id
            if (-not (Test-MangoState $before $id)) { throw 'Valor anterior no compatible.' }
            if (Test-SameMangoState $before (Get-MangoTarget $id) $id) { $record.before=$before; $record.status='no-needed'; Save-MangoJournal $journal; continue }
            if ($id -eq 'power') { Assert-HighPerformanceCompatible }
        } catch {
            $record.status='skipped'; Save-MangoJournal $journal
            Write-Host ($id + ': omitido. ' + $_.Exception.Message) -ForegroundColor Yellow; continue
        }
        $record.before=$before; $record.status='prepared'; Save-MangoJournal $journal
        if (-not (Test-SameMangoState (Read-MangoState $id) $before $id)) { $record.status='skipped'; Save-MangoJournal $journal; Write-Host ($id + ': cambio externo detectado.'); continue }
        try {
            Write-MangoState $id (Get-MangoTarget $id)
            $record.status='applied'
        } catch { Write-Host ($id + ': resultado incierto. ' + $_.Exception.Message) -ForegroundColor Yellow }
        Save-MangoJournal $journal
        if ($record.status -ne 'applied') { throw 'Se detuvieron los ajustes por un resultado incierto. Revisa DESHACER o el punto original.' }
    }
    foreach($module in @('cleanup','storage')) {
        if ($MangoServices -cnotcontains $module) { continue }
        $entry=[pscustomobject]@{id=$module;status='started'}
        $journal.maintenance+= $entry; Save-MangoJournal $journal
        try {
            if ($module -eq 'cleanup') { $entry.status=Clear-OldTemporaryFiles }
            else { Optimize-SystemStorage; $entry.status='completed' }
        } catch { $entry.status='failed'; Write-Host ($module + ': ' + $_.Exception.Message) -ForegroundColor Yellow }
        Save-MangoJournal $journal
    }
    Write-Host 'Resultado de la sesion (los estados omitidos no son mejoras aplicadas):'
    foreach($record in $journal.records) { Write-Host ($record.id + ': ' + (Get-MangoStatusLabel $record.status)) }
    foreach($entry in $journal.maintenance) { Write-Host ($entry.id + ': ' + (Get-MangoStatusLabel $entry.status)) }
    Write-Host ('Historial local: ' + $dir)
    Write-Host 'Algunos cambios requieren cerrar sesion o reiniciar. Volve a abrir Mango y elegi DESHACER para recuperar ajustes compatibles.'
}
function Get-MangoStatusLabel([string]$status) {
    switch ($status) {
        'eligible' { return 'compatible, pendiente de ejecutar' }
        'pending' { return 'pendiente' }
        'prepared' { return 'incierto, revisar' }
        'undo-prepared' { return 'reversion incierta, revisar' }
        'applied' { return 'aplicado' }
        'restored' { return 'restaurado' }
        'no-needed' { return 'no era necesario' }
        'skipped' { return 'omitido' }
        'started' { return 'iniciado, no confirmado' }
        'completed' { return 'completado' }
        'partial' { return 'parcial' }
        'failed' { return 'fallido' }
        default { return 'no reconocido' }
    }
}
function Show-MangoHistory {
    $history=@(Read-MangoHistory)
    if (-not $history.Count) { Write-Host 'No hay historial compatible.'; return }
    foreach($journal in ($history | Select-Object -First 10)) {
        Write-Host ($journal.createdUtc + ' / punto ' + $journal.checkpoint)
        foreach($record in $journal.records) { Write-Host ('  ' + $record.id + ': ' + (Get-MangoStatusLabel $record.status)) }
        foreach($entry in $journal.maintenance) { Write-Host ('  ' + $entry.id + ': ' + (Get-MangoStatusLabel $entry.status)) }
    }
}
# MANGO_ENTRYPOINT
$mutex=$null; $locked=$false
try {
    Assert-WindowsClient
    $ownerSid=[Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    Write-Host 'MANGO | ANALIZAR / APLICAR / DESHACER / HISTORIAL / SALIR'
    $option=Read-Host 'Elegi una opcion'
    if ($option -ceq 'ANALIZAR') { Show-MangoAnalysis }
    elseif ($option -ceq 'HISTORIAL') { Show-MangoHistory }
    elseif ($option -cin @('APLICAR','DESHACER')) {
    Assert-LocalAdmin
    # Power plan is computer-wide, so serialize all Mango operations, not just the current profile.
    $mutex=New-Object System.Threading.Mutex($false,'Global\MangoOptimizadorV2')
    try { $locked=$mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $locked=$true; Write-Host 'La ejecucion anterior se interrumpio. Se verificara el historial.' }
    if (-not $locked) { throw 'Mango ya se esta ejecutando.' }
    if ($option -ceq 'APLICAR') { Invoke-MangoApply }
    else { Invoke-MangoUndo }
    } else { Write-Host 'Cancelado. Sin cambios.' }
} catch { Write-Host ('Mango: ' + $_.Exception.Message) -ForegroundColor Yellow }
finally { if ($locked) { $mutex.ReleaseMutex() }; if ($mutex) { $mutex.Dispose() } }
Read-Host 'Enter para cerrar' | Out-Null
