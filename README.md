# Mango Optimizador

Landing comercial y flujo de solicitudes para servicios personalizados de optimización de videojuegos en PC.

## Desarrollo local

Requisitos: Node.js 22 o superior. Desde la raíz del repositorio:

```sh
npm install
npm test
npm run dev
```

Entrá en http://localhost:3000. Para verificar la compilación: `npm run build`.

## Neon

1. Creá un proyecto de PostgreSQL en Neon.
2. Abrí **SQL Editor**, pegá el contenido de [database/schema.sql](database/schema.sql) y ejecutalo una vez.
3. Copiá la conexión PostgreSQL de Neon (preferentemente la connection string pooled).
4. En desarrollo, creá un archivo `.env.local` basándote en `.env.example` y asigná la cadena a `DATABASE_URL`. No compartas ni subas la cadena a GitHub.

La aplicación solo escucha solicitudes cuando la variable está configurada y el esquema existe. No se necesitan claves de Neon en el navegador.

## Vercel

1. Importá el repositorio en Vercel y seleccioná **Next.js** como preset (root: `./`).
2. En **Environment Variables**, agregá `DATABASE_URL` con el valor copiado de Neon. Guardalo como una variable privada, nunca con el prefijo `NEXT_PUBLIC_`.
3. Desplegá el proyecto. Si agregaste la variable después del primer deploy, volvé a desplegar.
4. Probá seleccionar un juego, un plan y enviar una solicitud con tus datos de prueba.
5. Corroborá en Neon que la fila exista y que el plan, juego y precio coincidan.

Para una prueba, usá una base independiente de producción. Confirmá las condiciones del plan de Vercel antes de usarlo para una actividad comercial.

## Pedidos

Por ahora las solicitudes se consultan desde el SQL Editor de Neon:

```sql
SELECT request_code, created_at, name, email, game_id, other_game, plan_id,
       price_ars, device, goal, specs, notes, status
FROM optimization_requests
ORDER BY created_at DESC;
```

Para cambiar el estado de un pedido, reemplazá la referencia por su UUID:

```sql
UPDATE optimization_requests
SET status = 'contacted'
WHERE request_code = '00000000-0000-0000-0000-000000000000';
```

No existe un endpoint público de lectura de pedidos. El formulario guarda la solicitud; no procesa pagos, no envía correos automáticos y no ejecuta ajustes remotamente. La coordinación inicial es manual por email. Antes de publicar, definí condiciones del servicio, política de privacidad, datos de contacto y conservación de datos. Se incluyeron controles básicos del formulario y un límite anti-repetición por email; para tráfico público, conviene incorporar protección anti-bot/limitación por IP.

## Personalización

- Juegos, planes y precios: `lib/catalog.js`.
- Interfaz y contenido: `app/page.jsx`.
- Diseño responsive: `app/globals.css`.
- Validación y precio calculado del lado servidor: `lib/validate.js`.
- Backend: `app/api/solicitudes/route.js`.
- Base de datos: `database/schema.sql`.

No se garantiza una mejora numérica de FPS: cada equipo y juego es diferente.


## Optimizador de autoservicio

La portada y `/optimizar` comparten el catálogo granular de 19 ajustes con precios orientativos en ARS (no son cobros). La selección, los diagnósticos importados y el plan se procesan en el navegador sin iniciar sesión. `public/tools/mango-windows.ps1` es una herramienta experimental que ofrece pasos reversibles y requiere consentimiento local. El formulario comercial anterior está en `/soporte` y mantiene su API y base de datos original. No se incluyen aquí las nuevas cuentas, pagos ni migraciones de la rama de desarrollo.


## Diagnóstico web de FPS

El formulario opcional tiene cinco campos: procesador, tarjeta gráfica, capacidad de RAM, tipo de equipo y sistema operativo. Las marcas de CPU y GPU se agrupan dentro de sus respectivos menús. El tipo de equipo y sistema permiten elegir pasos seguros para Windows y evitar aplicar perfiles de escritorio a notebooks.

La detección explícita del navegador intenta leer la GPU y el sistema operativo, mientras que los hilos lógicos y memoria aproximada son pistas para completar manualmente. No reemplaza datos manuales ni toma los FPS del navegador como FPS de juego. CPU, GPU y RAM permiten generar recomendaciones personalizadas; el plan general sigue disponible sin hardware. Los FPS estimados se muestran por separado de los ajustes de optimización; no se garantizan.

### Estimador de FPS máximos (1080p, calidad baja)

La tarjeta muestra un solo valor aproximado por juego seleccionado. Es una estimación del promedio en el preset bajo, sin generación de cuadros, no un pico absoluto de FPS. La aproximación combina el límite de GPU (G3D relativo a RTX 4060) y CPU (índice de rendimiento en juegos relativo a referencias por juego) y utiliza el menor. Se aplica un factor heurístico conservador del 90% entre 8 y 15 GB de RAM y se redondea. No se hace una medición del juego, no se estima hardware desconocido, menos de 8 GB, ni sistemas no Windows identificados. El catálogo FC representa FC 27, GTA V representa el juego base, no FiveM. Las variantes GPU de notebook usan referencias móviles cuando están disponibles. Los datos y el modelo no son una garantía ni han sido validados con todos los equipos.

Fuentes:
- GPU scores: [PCGameBenchmarks](https://pcgamebenchmarks.com), [dataset CC BY 4.0](https://github.com/emilioagustin83/pc-game-fps-dataset). Adaptación de los puntajes G3D; licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Índices de CPU: [pc-metrics CPU gaming ranking](https://www.pc-metrics.com/en/cpus/).
- Referencias de FPS a 1080p Low: [pc-metrics RTX 4060](https://www.pc-metrics.com/en/fps/rtx-4060/) y RTX 4090. Cada perfil en lib/fps-estimates.js conserva sus URLs individuales. Son estimaciones publicadas, no resultados propios.
