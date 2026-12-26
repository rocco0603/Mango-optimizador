// Explicit, read-only Windows inventory. Only hardware fields needed by the calculator are exported.
// The command writes its JSON result to the clipboard; it never modifies settings.
export const WINDOWS_INVENTORY_COMMAND = "$c=Get-CimInstance Win32_Processor; $m=Get-CimInstance Win32_PhysicalMemory; $g=Get-CimInstance Win32_VideoController; $s=Get-CimInstance Win32_ComputerSystem; @{mango=1;cpu=@($c | ForEach-Object {$_.Name});ramBytes=($m | Measure-Object Capacity -Sum).Sum;ramModules=@($m).Count;gpu=@($g | ForEach-Object {$_.Name});deviceType=$s.PCSystemType;os='Windows'} | ConvertTo-Json -Compress | Set-Clipboard";
const textValue = value => typeof value==="string" && value.trim().length>0 && value.trim().length<=100 && !/[\u0000-\u001f\u007f]/.test(value) ? value.trim() : null;
const names=value=>Array.isArray(value)?[...new Set(value.map(textValue).filter(Boolean))].slice(0,16):[];
export function parseWindowsInventory(raw){
 if(typeof raw!=="string"||raw.length>12000)throw Error("El diagnóstico no tiene un formato válido.");
 let data;
 try{data=JSON.parse(raw.replace(/^\uFEFF/,""));}catch{throw Error("Pegá el resultado JSON completo del diagnóstico.");}
 if(!data||typeof data!=="object"||Array.isArray(data)||data.mango!==1||data.os!=="Windows")throw Error("El resultado no corresponde al diagnóstico de Mango.");
 const cpu=names(data.cpu),gpus=names(data.gpu).filter(name=>!/basic render|basic display|remote display|virtual display|microsoft basic|swiftshader/i.test(name));
 const values={os:"Windows"};
 if(cpu.length===1)values.cpuModel=cpu[0];
 if(typeof data.ramBytes==="number"&&Number.isSafeInteger(data.ramBytes)&&data.ramBytes>=1024**3&&data.ramBytes<=1024**4){
  const gb=data.ramBytes/1024**3;
  if(Number.isInteger(gb))values.ramSize=gb+" GB";
 }
 if(Number.isInteger(data.ramModules)&&data.ramModules>=1&&data.ramModules<=16){
  values.ramModules=data.ramModules===1?"1 módulo":data.ramModules===2?"2 módulos":"3 o más módulos";
 }
 if(data.deviceType===1)values.device="PC de escritorio";
 if(data.deviceType===2)values.device="Notebook";
 if(gpus.length===1)values.gpuModel=gpus[0];
 if(!values.cpuModel&&!values.ramSize&&!gpus.length)throw Error("El diagnóstico no encontró componentes suficientes.");
 return {values,gpus};
}
