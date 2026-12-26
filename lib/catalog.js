export const GAMES = [
  { id: "fortnite", name: "Fortnite", short: "FN", category: "Battle royale", color: "violet" },
  { id: "valorant", name: "VALORANT", short: "V", category: "FPS táctico", color: "red" },
  { id: "cs2", name: "Counter-Strike 2", short: "CS", category: "FPS competitivo", color: "orange" },
  { id: "warzone", name: "Warzone", short: "WZ", category: "Battle royale", color: "olive" },
  { id: "minecraft", name: "Minecraft", short: "MC", category: "Sandbox", color: "green" },
  { id: "rocket-league", name: "Rocket League", short: "RL", category: "Deportes", color: "blue" },
  { id: "gta-v", name: "GTA V / FiveM", short: "GT", category: "Mundo abierto", color: "emerald" },
  { id: "other", name: "Otro juego", short: "+", category: "Personalizado", color: "gray" }
];

export const PLANS = [
  {
    id: "essential", name: "Essential", price: 30000, tagline: "Lo necesario para jugar mejor.",
    features: ["Diagnóstico básico del equipo", "Configuración gráfica del juego elegido", "Ajustes seguros de Windows", "Recomendaciones de FPS y resolución"]
  },
  {
    id: "competitive", name: "Competitive", price: 50000, tagline: "Más estabilidad para competir.", featured: true,
    features: ["Todo lo del plan Essential", "Ajustes de GPU y drivers", "Configuración de latencia de entrada", "Revisión de procesos en segundo plano", "Prueba comparativa antes y después"]
  },
  {
    id: "elite", name: "Elite", price: 80000, tagline: "Una revisión completa de tu PC.",
    features: ["Todo lo del plan Competitive", "Análisis de CPU, GPU y RAM", "Revisión de red y estabilidad", "Optimización de hasta 3 juegos", "Guía de mantenimiento personalizada"]
  }
];

export const DEVICES = [{ id: "desktop", name: "PC de escritorio" }, { id: "laptop", name: "Notebook gamer" }];
export const GOALS = [{ id: "fps", name: "Más FPS" }, { id: "stability", name: "Menos tirones" }, { id: "latency", name: "Menor latencia" }, { id: "complete", name: "Optimización completa" }];
export const formatPrice = (price) => "$" + new Intl.NumberFormat("es-AR").format(price);
