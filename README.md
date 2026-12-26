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

### Objetivo de FPS estables máximos

La tarjeta de cada juego muestra una cifra estimada, sin consejos ni pasos de optimización. Se usa 1080p con gráficos mínimos en escenarios favorables; no se trata de un pico ni de un mínimo garantizado o de un 1% low medido. Para Fortnite el escenario es específicamente creativo y modo Rendimiento, con un objetivo optimista de 280 FPS para Ryzen 5 5600, RTX 3070 y 16 GB basado en un reporte de 240 sostenidos y picos superiores a 300; no se han medido 280 sostenidos. No representa una final de Battle Royale. El modelo usa esa referencia para escalar con índices relativos de hardware; no ha sido validado en todos los equipos. Los otros títulos usan el techo estimado de sus referencias a calidad baja, sin el descuento general del 10%. Se conserva la reserva heurística del 10% con 8–15 GB de RAM. La cifra se redondea hacia abajo; hardware desconocido o menos de 8 GB no recibe estimación.

Referencias:
- [PCGameBenchmarks — GPU scores, CC BY 4.0](https://github.com/emilioagustin83/pc-game-fps-dataset). Índices G3D adaptados, [licencia](https://creativecommons.org/licenses/by/4.0/).
- [pc-metrics — índices CPU](https://www.pc-metrics.com/en/cpus/) y estimaciones por juego; URLs específicas en lib/fps-estimates.js.
- [Fortnite en modo Rendimiento, equipo comparable](https://www.youtube.com/watch?v=p8wwqpaP5bE): sirve de contexto para la diferencia entre el modo Rendimiento y la calidad baja normal; no certifica FPS estables en creativo. La calibración de creativo es un reporte de usuario, no una prueba independiente.
