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

La portada ofrece cinco módulos automatizados con precios de referencia en ARS. `/optimizar` redirige al catálogo y `/fps` es una herramienta independiente y gratuita. Los cinco módulos suman $50.000 y el pack completo aplica 10% de descuento automáticamente ($45.000). `public/tools/mango-windows.ps1` es una herramienta experimental que ofrece pasos reversibles y requiere consentimiento local. El formulario comercial anterior está en `/soporte` y mantiene su API y base de datos original. No se incluyen aquí las nuevas cuentas, pagos ni migraciones de la rama de desarrollo.


## Diagnóstico web de FPS

El formulario opcional tiene cinco campos: procesador, tarjeta gráfica, capacidad de RAM, tipo de equipo y sistema operativo. Las marcas de CPU y GPU se agrupan dentro de sus respectivos menús. El tipo de equipo y sistema permiten elegir pasos seguros para Windows y evitar aplicar perfiles de escritorio a notebooks.

La detección explícita del navegador intenta leer la GPU y el sistema operativo, mientras que los hilos lógicos y memoria aproximada son pistas para completar manualmente. No reemplaza datos manuales ni toma los FPS del navegador como FPS de juego. CPU, GPU y RAM permiten generar recomendaciones personalizadas; el plan general sigue disponible sin hardware. Los FPS estimados se muestran por separado de los ajustes de optimización; no se garantizan.

### Objetivo de FPS estables máximos

La tarjeta muestra un objetivo estimado para el juego elegido, no un mínimo garantizado. Se calcula con referencias de GPU/CPU a calidad baja, ajustadas al hardware y RAM.

Referencias:
- [PCGameBenchmarks — GPU scores, CC BY 4.0](https://github.com/emilioagustin83/pc-game-fps-dataset). Índices G3D adaptados, [licencia](https://creativecommons.org/licenses/by/4.0/).
- [pc-metrics — índices CPU](https://www.pc-metrics.com/en/cpus/) y estimaciones por juego; URLs específicas en lib/fps-estimates.js.
- [Fortnite en modo Rendimiento, equipo comparable](https://www.youtube.com/watch?v=p8wwqpaP5bE): sirve de contexto para la diferencia entre el modo Rendimiento y la calidad baja normal; no certifica FPS estables en creativo. La calibración de creativo es un reporte de usuario, no una prueba independiente.


## Catálogo automatizado (versión de prueba)
La página pública ahora integra el juego con el formulario de hardware y descarga un único archivo PS1 con los módulos seleccionados: limpieza de temporales, Game Mode/captura, visual y energía. No hay checkout ni entrega protegida por pago en esta versión; los precios son provisionales. El script requiere Windows PowerShell 5.1 y administrador, anuncia los cambios y verifica un punto de restauración nuevo antes de aplicar cualquier módulo. Si Windows no lo crea (incluido el límite de 24 horas), se detiene. Los temporales antiguos directos de la carpeta estándar van a la Papelera con confirmación; el espacio se libera al vaciarla. No se cambian protecciones ni políticas de ejecución. Se guarda copia JSON de valores previos de registro y plan energético. Se requiere probar en VM Windows antes de producción comercial.

Fortnite: objetivo redondeado de 290 a partir de benchmarks de Ryzen 5 5600 + RTX 5060 de aproximadamente 292 y 303 FPS promedio en modo Rendimiento 1080p. Los índices relativos de CPU y GPU estiman el cuello de botella; no representa FPS mínimos garantizados ni 1% lows. [Benchmark independiente](https://www.bestcomp.cz/herni-testy/kolik-fps-ma-rtx-5060/).


## Catálogo comercial y calculadora independiente
Cinco módulos: limpieza, gaming, visual, energía y mantenimiento de la unidad del sistema. El último usa defrag /O /U en una unidad fija compatible; Windows decide la operación apropiada al medio. La descarga de prueba sigue sin cobro ni entrega protegida; no se ha conectado el checkout. El precio y descuento se calculan desde el mismo catálogo, sin importar si se elige el pack o los cinco módulos por separado. La página /fps solo ofrece detección web de GPU y sistema operativo: CPU, memoria y formato del equipo se completan manualmente. No es requisito para ninguna compra ni modifica los archivos elegidos.
