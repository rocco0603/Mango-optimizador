# Mango Optimizador - Windows utility v0.1
# No network, no downloads, no elevation, no execution policy change.
# The diagnostic is read-only; only option 2 or 3 can change the active power plan.
$ErrorActionPreference = 'Stop'
$guidPattern = '[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}'
$high = '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
$stateDir = Join-Path $env:LOCALAPPDATA 'MangoOptimizador'
$stateFile = Join-Path $stateDir 'power-before.txt'
function Invoke-PowerCfg {
    param([string[]]$Arguments)
    $result = & "$env:SystemRoot\System32\powercfg.exe" @Arguments 2>&1
    if ($LASTEXITCODE -ne 0) { throw 'Windows no permitio el comando powercfg. No se elevara ni cambiara la seguridad.' }
    return ($result -join "`n")
}
function Get-ActivePlan {
    $result = Invoke-PowerCfg -Arguments @('/getactivescheme')
    if ($result -notmatch $guidPattern) { throw 'No se detecto el plan actual.' }
    return $Matches[0].ToLowerInvariant()
}
function Get-DeviceKind {
    # Only confirmed desktop chassis types count as desktop. Unknown is not eligible.
    $types = @(Get-CimInstance Win32_SystemEnclosure | ForEach-Object {$_.ChassisTypes})
    $batteries = @(Get-CimInstance Win32_Battery)
    if ($batteries.Count -gt 0 -or @($types | Where-Object {$_ -in @(8,9,10,11,14,30,31,32)}).Count -gt 0) { return 'laptop' }
    if ($types.Count -gt 0 -and @($types | Where-Object {$_ -notin @(3,4,5,6,7,15,16,17,24,35,36)}).Count -eq 0) { return 'desktop' }
    return ''
}
function Export-MangoDiagnostic {
    $cpu = @(Get-CimInstance Win32_Processor | ForEach-Object {$_.Name}) -join '; '
    $gpu = @(Get-CimInstance Win32_VideoController | ForEach-Object {$_.Name}) -join '; '
    $computer = Get-CimInstance Win32_ComputerSystem
    $os = (Get-CimInstance Win32_OperatingSystem).Caption
    $storage = ''
    try { $storage = @(Get-PhysicalDisk | ForEach-Object { [string]$_.MediaType } | Sort-Object -Unique) -join '; ' } catch {}
    $result = [ordered]@{schema=1;cpu=$cpu;gpu=$gpu;ramGB=[Math]::Round($computer.TotalPhysicalMemory/1GB,1);os=$os;device=(Get-DeviceKind);storage=$storage}
    $documents = [Environment]::GetFolderPath('MyDocuments')
    if (-not (Test-Path -LiteralPath $documents -PathType Container)) { throw 'No se encontro la carpeta Documentos.' }
    $path = Join-Path $documents ('mango-diagnostico-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + [guid]::NewGuid().ToString('N').Substring(0,8) + '.json')
    $result | ConvertTo-Json -Depth 3 | Out-File -LiteralPath $path -Encoding UTF8 -NoClobber
    Write-Host "Diagnostico guardado en: $path"
    Write-Host 'Importalo desde la web si asi lo deseas. No se ha enviado nada.'
}
function Test-PowerPlan {
    if ((Get-DeviceKind) -ne 'desktop') { throw 'Esta prueba solo se permite en equipos de escritorio identificados con certeza.' }
    if (Test-Path -LiteralPath $stateFile) { throw 'Ya existe una copia del plan anterior. Restaura primero antes de volver a probar.' }
    $current = Get-ActivePlan
    if ($current -eq $high) { Write-Host 'Alto rendimiento ya esta activo. No se cambio nada.'; return }
    $plans = Invoke-PowerCfg -Arguments @('/list')
    if ($plans -notmatch [regex]::Escape($high)) { throw 'El plan Alto rendimiento no esta instalado. No se creara ni se modificara nada.' }
    Write-Host 'El cambio puede aumentar consumo y temperatura. No garantiza mas FPS.'
    Write-Host "Plan actual: $current. Destino: Alto rendimiento."
    if ((Read-Host 'Escribi APLICAR para confirmar') -cne 'APLICAR') { Write-Host 'Cancelado.'; return }
    New-Item -ItemType Directory -Path $stateDir -Force | Out-Null
    # Never overwrite an existing restore record.
    $current | Out-File -LiteralPath $stateFile -Encoding ascii -NoClobber
    Invoke-PowerCfg -Arguments @('/setactive',$high) | Out-Null
    if ((Get-ActivePlan) -ne $high) { throw 'No se pudo verificar el cambio. La copia del plan previo se conserva.' }
    Write-Host 'Plan Alto rendimiento activo. Compara el juego y la temperatura. Para revertir, ejecuta la opcion 3.'
}
function Restore-PowerPlan {
    if (-not (Test-Path -LiteralPath $stateFile -PathType Leaf)) { Write-Host 'No hay un plan anterior guardado.'; return }
    $previous = (Get-Content -LiteralPath $stateFile -Raw).Trim()
    if ($previous -notmatch ('^' + $guidPattern + '$')) { throw 'Copia del plan anterior invalida.' }
    $plans = Invoke-PowerCfg -Arguments @('/list')
    if ($plans -notmatch [regex]::Escape($previous)) { throw 'El plan anterior no existe; no se cambiara nada.' }
    Write-Host "Se restaurara el plan: $previous"
    if ((Read-Host 'Escribi RESTAURAR para confirmar') -cne 'RESTAURAR') { Write-Host 'Cancelado.'; return }
    Invoke-PowerCfg -Arguments @('/setactive',$previous) | Out-Null
    if ((Get-ActivePlan) -ne $previous.ToLowerInvariant()) { throw 'No se verifico la restauracion. Se conserva la copia.' }
    # Archive only our own restore record, preserving the previous value.
    $archive = Join-Path $stateDir ('power-restored-' + [guid]::NewGuid().ToString('N') + '.txt')
    Move-Item -LiteralPath $stateFile -Destination $archive
    Write-Host 'Plan anterior restaurado y verificado.'
}
Write-Host 'Mango Optimizador - herramienta local'
Write-Host '1. Exportar diagnostico (solo lectura)'
Write-Host '2. Probar Alto rendimiento (escritorio, opcional y reversible)'
Write-Host '3. Restaurar plan de energia anterior'
Write-Host '0. Salir'
try {
    switch (Read-Host 'Elegi una opcion') {
        '1' { Export-MangoDiagnostic }
        '2' { Test-PowerPlan }
        '3' { Restore-PowerPlan }
        '0' { Write-Host 'Sin cambios.' }
        default { Write-Host 'Opcion no valida. Sin cambios.' }
    }
} catch { Write-Host ('Mango: ' + $_.Exception.Message) -ForegroundColor Yellow }
Read-Host 'Enter para cerrar' | Out-Null
