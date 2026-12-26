# Mango Optimizador

Next.js + Neon + Vercel. La rama de actualización sustituye los planes fijos por solicitudes personalizadas. **No desplegar directamente a producción:** validar primero en una rama de Neon aislada y un Preview de Vercel.

## Desarrollo y migración

1. Node.js 22 o superior. Ejecutar `npm install`, `npm test`, `npm run build`, `npm run dev`.
2. Crear una rama de Neon de pruebas (sin credenciales ni datos de producción en pruebas públicas).
3. Si la base es nueva, ejecutar `database/schema.sql` y después `database/migrations/002_personalized.sql` en SQL Editor. Si ya existe, solo la migración 002. No se elimina ni modifica ninguna fila del sistema anterior. Las solicitudes anteriores se muestran aparte, en modo lectura.
4. Configurar las variables privadas de `.env.example` en Vercel Preview o `.env.local`. No publicar contraseñas ni tokens.
5. Configurar ADMIN_EMAILS antes de abrir el acceso público: dos correos separados por comas. Cada administrador solicita su enlace de activación en /cuenta y establece su propia contraseña tras verificar el correo. No existe registro público de administradores.
6. Desde /admin, crear y publicar servicios y precios reales. No hay servicios ni precios sembrados. Sin catálogo publicado, el cliente puede solicitar una cotización general.

## Correo

Usamos la API de Resend. Crear una cuenta, verificar un dominio remitente, configurar una API key solo de envío y MAIL_FROM (por ejemplo, Mango <notificaciones@TU-DOMINIO>). APP_URL debe ser la URL HTTPS del entorno de prueba y ser accesible al cliente. Los enlaces se transmiten por correo con fragmento, no por URL de servidor; los tokens se guardan exclusivamente por hash. Caducidad: solicitud 7 días, activación 30 minutos. Se pueden renovar y revocar enlaces de solicitud. Si el correo falla, la solicitud queda guardada y el cliente puede solicitar otro enlace con su referencia y email. Al confirmar el correo de una cuenta, el historial dinámico incluye las nuevas solicitudes y las solicitudes anteriores en modo lectura. Las antiguas también se conservan en el panel histórico separado.

## Mercado Pago (SOLO PRUEBAS)

- Crear una aplicación Checkout Pro usando Orders API en [Mercado Pago Developers](https://www.mercadopago.com.ar/developers/panel/app).
- En credenciales de prueba, configurar MP_TEST_ACCESS_TOKEN y MP_TEST_SELLER_ID (ID de vendedor de prueba). El código solo acepta tokens TEST- y órdenes de prueba ORDTST.
- Configurar webhooks de prueba para Order (Mercado Pago) hacia APP_URL/api/mercadopago/webhook. Copiar firma secreta en MP_WEBHOOK_SECRET.
- Configurar MP_MODE=test SOLO en el entorno de prueba aislado; por defecto disabled. No existe modo de producción en este código.
- Crear solicitud, emitir presupuesto, confirmar desde la cuenta o el enlace, entrar al checkout con medios de prueba y comprobar el webhook y la reconciliación. La order se crea con una clave de idempotencia estable por presupuesto; el reembolso total de prueba tiene su propia clave estable. La referencia, monto, moneda, vendedor y estado se verifican con GET a Mercado Pago. El redirect nunca valida un pago.
- Si una orden falla o caduca, no se crea una segunda automáticamente. Revisar en Mercado Pago antes de habilitar un nuevo intento.
- Documentación oficial: https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/create-order y https://www.mercadopago.com.ar/developers/es/docs/checkout-pro-orders/notifications.

## Pruebas y control de lanzamiento

Revisar en un Preview de Vercel:
- Formulario, catálogo vacío/activo, componentes vacíos, varios juegos, datos inválidos, IDs inactivos, precios manipulados.
- Activación y recuperación por correo; enlaces vencidos/revocados, dos admins con credenciales independientes, cliente no autorizado en /api/admin, acceso a solicitud ajena denegado.
- Emitir/reemplazar/rechazar presupuesto; confirmar solo la versión actual; solicitudes repetidas y concurrentes.
- Checkout Pro de pruebas: importe, moneda, referencia, webhook sin firma/firma alterada, notificación repetida y fuera de orden, pago pendiente/aprobado/rechazado/cancelado/reembolsado.
- Confirmar que una optimización no pueda avanzar antes de un pago aprobado de prueba.

Pendiente antes de cobros reales: MFA administrativo, auditoría especializada e integración real verificada, control antibot/limitación por IP en plataforma, expiración y limpieza periódica de sesiones/tokens/contadores, pruebas de concurrencia y casos adversos contra Neon, reintentos seguros de órdenes expiradas, mecanismos de reconciliación y alertas, consentimiento/política de privacidad/condiciones comerciales y habilitación de cuenta comercial. No usar este Preview para cobros ni datos reales.

## Notas de seguridad y alcance

Validación Zod, consultas parametrizadas, Argon2id, cookies HttpOnly/SameSite=Strict (Secure en producción), origen de mutaciones obligatorio, tokens aleatorios y almacenados como hash, registro de cambios administrativos, límites persistentes por correo y globales. Los paneles muestran los últimos 200 registros; no hay paginación ni calendario todavía. La activación administrativa usa la lista privada ADMIN_EMAILS y correo verificado. No habilitar pagos reales sin 2FA.

### Verificación en dos pasos de administradores

Aplicar `database/migrations/003_admin_mfa.sql` antes de desplegar la rama. Definir `MFA_ENCRYPTION_KEY` como secreto de 32 bytes en base64url (por ejemplo, generado localmente con `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('base64url'))"`). No pegarlo en issues, commits o mensajes. Usar una clave distinta por entorno y conservar una copia segura: rotarla sin migrar los factores existentes impide descifrarlos.

El primer inicio de sesión administrativo exige registrar TOTP con una aplicación autenticadora. Los siguientes exigen contraseña y un código; la sesión completa solo se crea tras validarlos. Guardar los ocho códigos de recuperación únicos que se muestran al enrolar. El restablecimiento de contraseña no elimina MFA. Los clientes conservan su inicio normal. Si se pierden autenticador y códigos, no hay recuperación automática por correo: definir un procedimiento verificable antes de producción. No activar cobros reales hasta validar las dos cuentas administrativas y su MFA integralmente.

### Autoservicio (Preview)

`/optimizar` genera un plan local de pasos según hardware, juego y objetivo; no inventa FPS previstos, no envía datos importados ni necesita cuenta. `public/tools/mango-windows.ps1` ofrece diagnóstico de solo lectura y una prueba optativa del plan de energía existente en PCs de escritorio identificadas, previa confirmación explícita, con copia del plan previo y restauración verificable. No se solicita elevación, no se alteran protecciones ni políticas de ejecución. La herramienta requiere revisión y pruebas en más equipos antes de producción. El formulario anterior se conserva como soporte personalizado; no hay precios definitivos ni pagos reales habilitados.

### Acceso administrativo por usuario (Preview)

Aplicar `004_admin_username.sql`. Asignar los identificadores únicos a las cuentas administrativas ya autorizadas en Neon (sin publicar correos ni contraseñas en el repositorio). `ADMIN_AUTH_MODE=password_preview` permite acceso por usuario y contraseña en Vercel Preview exclusivamente; producción mantiene MFA obligatorio. La contraseña se establece mediante un enlace de activación de un solo uso (30 minutos) entregado de forma privada; no registrar contraseñas en el código ni enviarlas por chat. El optimizador y las solicitudes permanecen disponibles sin iniciar sesión.

### Flujo de autoservicio unificado

La portada y `/optimizar` comparten el mismo formulario. Elegir categorías de optimización digital es obligatorio; hardware, videojuegos, objetivo, notas y mediciones son opcionales. Categorías provisionales sin precios comerciales. La ayuda personalizada y las solicitudes anteriores se mantienen en `/soporte`. El archivo PowerShell se personaliza exclusivamente mediante una lista allowlist de servicios; no interpola texto ni datos de hardware. El modo limpieza revisa solo temporales directos del usuario de más de siete días, permite moverlos a cuarentena tras confirmación y restaurarlos sin sobrescribir archivos. No elimina datos automáticamente ni promete liberar espacio sin descartar voluntariamente la cuarentena. El ajuste de energía es reversible y solo para escritorio confirmado. No se ejecuta automáticamente ni se eleva. Probar en distintos Windows antes de producción.


### Catálogo individual (Preview)

El catálogo de autoservicio incluye 19 ajustes filtrables por categoría y búsqueda. Los valores ARS son referencias provisionales internas; **no generan cobros, no se envían a Mercado Pago y no sustituyen un presupuesto aprobado**. Editarlos en `lib/individual-services.js`. Hardware, juegos, notas y mediciones siguen siendo opcionales. Solo los pasos seleccionados se incluyen en el plan, además de la comprobación inicial y final; los automáticos disponibles son temporales y energía en escritorio compatible. La descarga contiene solo las opciones automáticas seleccionadas y compatibles. El soporte humano conserva su flujo independiente y su catálogo administrable en Neon.
