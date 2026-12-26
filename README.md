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

No requiere archivos importados ni FPS introducidos manualmente. La detección explícita del navegador recoge, cuando están disponibles, el renderer WebGL, hilos lógicos, memoria aproximada, sistema, pantalla y tipo de conexión; mide además la cadencia de animación del navegador (no FPS de videojuegos). Los datos permanecen en el cliente. CPU, GPU y RAM deben completarse para generar recomendaciones de máximo rendimiento personalizadas; el plan general sigue disponible sin hardware. No se estiman ni garantizan FPS de videojuegos.

Los componentes se pueden completar mediante menús manuales. `Detectar todo` y los botones de detección individual rellenan únicamente los campos con señales fiables; no reemplazan datos manuales. La RAM aproximada, los hilos de CPU y la cadencia de pantalla se muestran como pistas, no como especificaciones confirmadas. El diagnóstico de FPS se encuentra en la columna derecha.
