# Synthetic-only tests. Never dot-source the entrypoint or execute real registry/power/restore/cleanup commands.
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$scriptPath=Join-Path $root 'public\tools\mango-windows.ps1'
$tokens=$null;$parseErrors=$null
$ast=[System.Management.Automation.Language.Parser]::ParseFile($scriptPath,[ref]$tokens,[ref]$parseErrors)
if ($parseErrors.Count) { throw ($parseErrors | Out-String) }
$functions=@('Test-MangoState','Test-SameMangoState','Get-MangoTarget','Get-MangoUndoDecision','Assert-MangoJournal','Get-JournalPath','Save-MangoJournal','Read-MangoHistory','Invoke-MangoUndo','Invoke-MangoApply','Show-MangoHistory','Get-MangoStatusLabel','Assert-MangoSelection','Get-MangoAnalysis','Show-MangoAnalysis')
foreach($name in $functions) {
    $node=$ast.Find({param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $n.Name -ceq $name},$true)
    if (-not $node) { throw 'Missing function.' }
    . ([scriptblock]::Create($node.Extent.Text))
}
$catalogNode=$ast.Find({param($n) $n -is [System.Management.Automation.Language.AssignmentStatementAst] -and $n.Left.Extent.Text -ceq '$catalog'},$true)
. ([scriptblock]::Create($catalogNode.Extent.Text))
$allowed=@('cleanup','gaming','visual','energy','storage')
$ownerSid='synthetic-test-profile'
$script:pass=0
function Assert-Equal($actual,$expected,[string]$message) {
    if ($actual -cne $expected) { throw "$message : expected $expected got $actual" }
    $script:pass++; Write-Host "PASS: $message"
}
function Assert-Throws([scriptblock]$code,[string]$message) {
    $threw=$false; try { & $code } catch { $threw=$true }
    Assert-Equal $threw $true $message
}
function State([int]$value) { return [pscustomobject]@{present=$true;kind='DWord';value=$value} }
function Absent { return [pscustomobject]@{present=$false;kind=$null;value=$null} }
$r=[pscustomobject]@{id='game-mode';before=(Absent);status='applied'}
Assert-Equal (Get-MangoUndoDecision $r (State 1)) 'restore' 'Undo originally missing value'
Assert-Equal (Get-MangoUndoDecision $r (State 0)) 'conflict' 'Preserve external change'
Assert-Equal (Get-MangoUndoDecision $r (Absent)) 'already' 'Idempotent undo'
$r.status='prepared'
Assert-Equal (Get-MangoUndoDecision $r (State 1)) 'uncertain' 'Interrupted apply not guessed'
$r.status='undo-prepared'
Assert-Equal (Get-MangoUndoDecision $r (Absent)) 'already' 'Interrupted undo recognized if original returned'
Assert-Equal (Get-MangoUndoDecision $r (State 1)) 'uncertain' 'Interrupted undo not retried blindly'
$r.id='not-allowed';Assert-Equal (Get-MangoUndoDecision $r (State 1)) 'invalid' 'Reject unknown adjustment'
Assert-Equal (Test-MangoState ([pscustomobject]@{present=$true;kind='String';value='1'}) 'game-mode') $false 'Reject wrong registry type'
Assert-Equal (Test-MangoState (State 2) 'game-mode') $false 'Reject unexpected toggle value'
Assert-Equal (Test-MangoState (Get-MangoTarget 'power') 'power') $true 'Valid power plan'
Assert-Equal (Test-MangoState ([pscustomobject]@{present=$true;kind='PowerPlan';value='bad'}) 'power') $false 'Reject invalid power GUID'
# All filesystem I/O is in a unique synthetic folder under this workspace.
$originalLocal=$env:LOCALAPPDATA
$env:LOCALAPPDATA=Join-Path $root ('synthetic-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $env:LOCALAPPDATA | Out-Null
$script:states=@{'game-mode'=(Absent);'capture'=(State 1);'dvr'=(State 0);'transparency'=(State 1);'animations'=(State 1)}
$script:writes=0
$script:events=New-Object System.Collections.Generic.List[string]
function Read-MangoState([string]$id) { return $script:states[$id] }
$script:failWrite=$false; $script:failCheckpoint=$false
function Write-MangoState([string]$id,$state) { $script:events.Add("write:$id");$script:writes++;$script:states[$id]=$state; if ($script:failWrite) { throw 'Synthetic interruption after write' } }
function New-MangoCheckpoint { $script:events.Add('checkpoint'); if ($script:failCheckpoint) { throw 'Synthetic checkpoint failure' }; return 123 }
function Read-Host { param([string]$Prompt) return $script:choice }
function Assert-HighPerformanceCompatible { throw 'Not used by synthetic test.' }
function Clear-OldTemporaryFiles { throw 'Not used by synthetic test.' }
function Optimize-SystemStorage { throw 'Not used by synthetic test.' }
function Get-SafeTemp { return 'synthetic' }
function Get-OldTemporaryFiles { return @([pscustomobject]@{Length=1MB},[pscustomobject]@{Length=2MB}) }
function Get-CompatibleSystemDrive { return 'X:' }
try {
    $MangoServices=@('gaming','cleanup','storage')
    $scan=@(Get-MangoAnalysis)
    Assert-Equal (@($scan | Where-Object status -eq 'eligible').Count) 4 'Preflight counts compatible changes and maintenance'
    Assert-Equal (@($scan | Where-Object status -eq 'no-needed').Count) 1 'Preflight detects already configured value'
    Assert-Equal $script:writes 0 'Preflight performs no simulated writes'
    Assert-Equal $script:events.Count 0 'Preflight does not create checkpoint'
    Assert-Equal (@(Read-MangoHistory).Count) 0 'Preflight does not create journal'
    $MangoServices=@('gaming')
    $script:choice='APLICAR'
    Invoke-MangoApply
    Assert-Equal $script:events[0] 'checkpoint' 'Checkpoint before simulated writes'
    Assert-Equal $script:writes 2 'Only settings needing a change are touched'
    $history=@(Read-MangoHistory)
    Assert-Equal $history.Count 1 'Journal readable after atomic writes'
    $journal=$history[0]
    Assert-Equal ($journal.records | Where-Object id -eq 'game-mode').status 'applied' 'Applied tracked'
    Assert-Equal ($journal.records | Where-Object id -eq 'dvr').status 'no-needed' 'Unnecessary change tracked'
    Assert-Equal ($journal.records | Where-Object id -eq 'game-mode').before.present $false 'Absent prior value preserved'
    Assert-Throws { Assert-MangoJournal $journal 'wrong-user' $journal.session } 'Wrong Windows profile rejected'
    $clone=$journal | ConvertTo-Json -Depth 8 | ConvertFrom-Json
    $clone.records+= $clone.records[0]
    Assert-Throws { Assert-MangoJournal $clone $ownerSid $clone.session } 'Duplicate operation rejected'
    $script:states['capture']=(State 1) # user already reverted externally
    $script:choice='TODO'
    Invoke-MangoUndo
    Assert-Equal $script:writes 3 'Undo only remaining changed value'
    Assert-Equal $script:states['game-mode'].present $false 'Restored absence'
    $journal=@(Read-MangoHistory)[0]
    Assert-Equal ($journal.records | Where-Object id -eq 'game-mode').status 'restored' 'Undo recorded'
    Assert-Equal ($journal.records | Where-Object id -eq 'capture').status 'restored' 'Already reverted value marked restored'
    Invoke-MangoUndo
    Assert-Equal $script:writes 3 'Repeated undo has no writes'
    # Interrupted journal blocks fresh apply when not safely resolved.
    $journal.records[0].status='prepared';Save-MangoJournal $journal
    $script:choice='APLICAR'
    Assert-Throws { Invoke-MangoApply } 'Uncertain operation blocks fresh apply'
    Assert-Equal $script:writes 3 'Blocked apply makes no simulated writes'
    $journal.records[0].status='restored';Save-MangoJournal $journal
    $script:failCheckpoint=$true
    Assert-Throws { Invoke-MangoApply } 'Checkpoint failure stops execution'
    Assert-Equal $script:writes 3 'No writes after checkpoint failed'
    $script:failCheckpoint=$false; $script:failWrite=$true
    $MangoServices=@('visual')
    Assert-Throws { Invoke-MangoApply } 'Partial write stops subsequent adjustments'
    Assert-Equal $script:writes 4 'No further changes after incomplete write'
    $latest=@(Read-MangoHistory)[0]
    Assert-Equal ($latest.records | Where-Object id -eq 'transparency').status 'prepared' 'Interrupted change remains uncertain in journal'
    Assert-Equal ($latest.records | Where-Object id -eq 'animations').status 'pending' 'Unexecuted change not marked applied'
    $script:failWrite=$false; $script:choice='TODO'
    Invoke-MangoUndo
    Assert-Equal $script:writes 4 'Uncertain value never restored automatically'
} finally { $env:LOCALAPPDATA=$originalLocal }
Write-Host "Total assertions: $script:pass"
