// Precios ARS de referencia para la versión de prueba. No son cargos ni presupuestos definitivos.
export const INDIVIDUAL_SERVICES = [
  {
    "id": "temp",
    "group": "Limpieza",
    "name": "Archivos temporales",
    "detail": "Revisá temporales y aislá archivos que no necesitás.",
    "price": 3500,
    "time": "5 min",
    "mode": "Automatizable",
    "legacy": "cleanup",
    "step": "temp"
  },
  {
    "id": "storage",
    "group": "Limpieza",
    "name": "Espacio en disco",
    "detail": "Identificá qué ocupa almacenamiento y revisá las opciones de limpieza.",
    "price": 4000,
    "time": "10 min",
    "mode": "Guiado",
    "legacy": "cleanup",
    "step": "storage"
  },
  {
    "id": "apps",
    "group": "Limpieza",
    "name": "Programas innecesarios",
    "detail": "Detectá aplicaciones que ya no usás y revisá su desinstalación.",
    "price": 4000,
    "time": "10 min",
    "mode": "Guiado",
    "legacy": "cleanup",
    "step": "apps"
  },
  {
    "id": "storage-sense",
    "group": "Limpieza",
    "name": "Limpieza programada",
    "detail": "Configurá el Sensor de almacenamiento sin borrar Descargas.",
    "price": 2500,
    "time": "3 min",
    "mode": "Windows",
    "legacy": null,
    "step": null
  },
  {
    "id": "startup-apps",
    "group": "Windows",
    "name": "Inicio de Windows",
    "detail": "Reducí aplicaciones que se abren al encender tu PC.",
    "price": 4000,
    "time": "5 min",
    "mode": "Windows",
    "legacy": "startup",
    "step": "startup"
  },
  {
    "id": "background",
    "group": "Windows",
    "name": "Procesos en segundo plano",
    "detail": "Revisá aplicaciones, grabaciones y overlays innecesarios.",
    "price": 4500,
    "time": "5 min",
    "mode": "Guiado",
    "legacy": null,
    "step": null
  },
  {
    "id": "game-mode",
    "group": "Windows",
    "name": "Modo Juego",
    "detail": "Comprobá la configuración de Windows orientada a juegos.",
    "price": 2500,
    "time": "2 min",
    "mode": "Windows",
    "legacy": "gaming",
    "step": "game-mode"
  },
  {
    "id": "energy",
    "group": "Windows",
    "name": "Plan de energía",
    "detail": "Compará perfiles de energía compatibles con tu equipo.",
    "price": 3500,
    "time": "3 min",
    "mode": "Automatizable en escritorio",
    "legacy": "gaming",
    "step": "power"
  },
  {
    "id": "disk-health",
    "group": "Windows",
    "name": "Estado del almacenamiento",
    "detail": "Comprobá la actividad del disco y la optimización programada.",
    "price": 4500,
    "time": "5 min",
    "mode": "Guiado",
    "legacy": null,
    "step": null
  },
  {
    "id": "security-check",
    "group": "Windows",
    "name": "Revisión de seguridad",
    "detail": "Comprobá el estado de Protección de Windows y actualizaciones.",
    "price": 3500,
    "time": "10 min",
    "mode": "Guiado",
    "legacy": null,
    "step": null
  },
  {
    "id": "game-graphics",
    "group": "Gaming",
    "name": "Gráficos y FPS",
    "detail": "Ajustá opciones de renderizado, resolución y límite de FPS.",
    "price": 7000,
    "time": "10 min",
    "mode": "Guiado",
    "legacy": "gaming",
    "step": "graphics"
  },
  {
    "id": "gpu-driver",
    "group": "Gaming",
    "name": "Controlador gráfico",
    "detail": "Revisá el driver oficial para tu GPU.",
    "price": 5000,
    "time": "10 min",
    "mode": "Guiado",
    "legacy": "gaming",
    "step": "drivers"
  },
  {
    "id": "monitor-hz",
    "group": "Gaming",
    "name": "Frecuencia del monitor",
    "detail": "Comprobá los Hz y la configuración de pantalla avanzada.",
    "price": 3000,
    "time": "3 min",
    "mode": "Windows",
    "legacy": "gaming",
    "step": "refresh"
  },
  {
    "id": "input-latency",
    "group": "Gaming",
    "name": "Latencia de entrada",
    "detail": "Revisá sincronización, respuesta y estabilidad de FPS.",
    "price": 5500,
    "time": "8 min",
    "mode": "Guiado",
    "legacy": null,
    "step": null
  },
  {
    "id": "stutters",
    "group": "Diagnóstico",
    "name": "Tirones y saturación",
    "detail": "Detectá si CPU, GPU, RAM o disco se saturan durante el problema.",
    "price": 6500,
    "time": "10 min",
    "mode": "Guiado",
    "legacy": "stability",
    "step": "resource"
  },
  {
    "id": "ram-check",
    "group": "Diagnóstico",
    "name": "Memoria RAM",
    "detail": "Revisá capacidad, velocidad y canales disponibles.",
    "price": 4000,
    "time": "5 min",
    "mode": "Guiado",
    "legacy": null,
    "step": null
  },
  {
    "id": "network-test",
    "group": "Conexión",
    "name": "Ping y pérdida de paquetes",
    "detail": "Comprobá la estabilidad de tu conexión durante una partida.",
    "price": 5000,
    "time": "5 min",
    "mode": "Guiado",
    "legacy": "network",
    "step": "network"
  },
  {
    "id": "network-load",
    "group": "Conexión",
    "name": "Conexión en segundo plano",
    "detail": "Detectá descargas y aplicaciones que compiten por la red.",
    "price": 3500,
    "time": "5 min",
    "mode": "Guiado",
    "legacy": null,
    "step": null
  },
  {
    "id": "thermal-check",
    "group": "Diagnóstico",
    "name": "Temperaturas y consumo",
    "detail": "Revisá temperaturas y posibles límites térmicos sin tocar hardware.",
    "price": 5500,
    "time": "10 min",
    "mode": "Guiado",
    "legacy": "thermal",
    "step": "thermal"
  }
];
export const SERVICE_GROUPS = ["Limpieza","Windows","Gaming","Conexión","Diagnóstico"];
export function estimateServices(ids=[]){return INDIVIDUAL_SERVICES.filter(s=>ids.includes(s.id)).reduce((sum,s)=>sum+s.price,0);}
