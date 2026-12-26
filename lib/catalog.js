export const GAMES = [
  { id: "pc-general", name: "PC en general", short: "PC", category: "Windows y uso diario", color: "gray" },
  { id: "fortnite", name: "Fortnite", short: "FN", category: "Battle royale", color: "violet" },
  { id: "valorant", name: "VALORANT", short: "V", category: "FPS táctico", color: "red" },
  { id: "cs2", name: "Counter-Strike 2", short: "CS", category: "FPS competitivo", color: "orange" },
  { id: "warzone", name: "Warzone", short: "WZ", category: "Battle royale", color: "olive" },
  { id: "minecraft", name: "Minecraft", short: "MC", category: "Sandbox", color: "green" },
  { id: "rocket-league", name: "Rocket League", short: "RL", category: "Deportes", color: "blue" },
  { id: "gta-v", name: "GTA V / FiveM", short: "GT", category: "Mundo abierto", color: "emerald" },
  { id: "apex", name: "Apex Legends", short: "AP", category: "Battle royale", color: "red" },
  { id: "league", name: "League of Legends", short: "LOL", category: "MOBA", color: "blue" },
  { id: "fc", name: "EA Sports FC", short: "FC", category: "Deportes", color: "green" },
  { id: "other", name: "Otro juego", short: "+", category: "Personalizado", color: "gray" }
];

export const DEVICES = [{ id: "desktop", name: "PC de escritorio" }, { id: "laptop", name: "Notebook gamer" }];
export const GOALS = [{ id: "fps", name: "Más FPS" }, { id: "stability", name: "Menos tirones" }, { id: "latency", name: "Menor latencia" }, { id: "complete", name: "Optimización completa" }, { id: "windows", name: "Mejor funcionamiento de Windows" }];
export const formatPrice = (price) => "$" + new Intl.NumberFormat("es-AR").format(price);
