# Portal B2B CITAC

Portal B2B para el **Cluster de Innovación Tecnológica Argentina y China (CITAC)**. Centraliza misiones comerciales, agenda, directorio de empresas, contactos, directivas, anuncios, videoconferencias y chat entre participantes argentinos y chinos.

🎬 **Video explicativo (52 s, con captions en español):** [`docs/video-explicativo.mp4`](./docs/video-explicativo.mp4) · [guion y capítulos](./docs/video-explicativo.md).

## Roadmap funcional

- **Misiones**: creación, edición, publicación, invitación y confirmación de participantes; ciudades y rango de fechas.
- **Agenda**: días y actividades por misión, con horario, tipo, empresa asociada y soporte bilingüe.
- **Empresas y productos**: directorio con fichas de empresa, productos, país (AR/CN) y ownership por participante chino/admin; directorio público en `/empresas`.
- **Contactos / interacciones B2B**: registro simple de interacciones (empresa, tipo, resumen) con seguimiento.
- **Directivas y anuncios**: contenido operativo/publicado, con versión ES/ZH y edición desde la interfaz (solo admin).
- **Videoconferencias**: reuniones Jitsi con sala única, participantes, estado, join token temporal y grabación.
- **Chat**: canales por misión (general, empresa, sector, DM), mensajes, adjuntos, reacciones, lectura y eventos Socket.io.
- **Administración**: métricas, gestión de usuarios y webhooks salientes.
- **API REST v1**: autenticación, paginación cursor, validación Zod, errores tipados, rate limit y auditoría.

## Stack

- **Frontend/Backend**: Next.js 14 (App Router), React 18, TypeScript.
- **UI**: Tailwind CSS, componentes shadcn/ui, Radix UI, Lucide.
- **Datos**: Prisma + PostgreSQL 16.
- **Auth**: NextAuth v5 con Google OAuth y WeChat (sin passwords), estrategia JWT. La identidad es por proveedor: Google usa el email, WeChat usa el `unionid` (WeChat no devuelve email).
- **i18n**: `next-intl` con locales `es` y `zh-CN`.
- **Tiempo real**: Socket.io embebido en el proceso Node vía `instrumentation.ts`.
- **Video**: Jitsi self-hosted / externo.
- **Storage**: S3-compatible (AWS S3, Cloudflare R2, MinIO).
- **Tests**: Vitest (unit + integration) y Playwright (E2E).

## Requisitos

- **Node.js** >= 18.17.
- **npm** (el repo incluye `package-lock.json`).
- **PostgreSQL 16** (local, Docker o administrado).
- **Docker** opcional, recomendado para levantar PostgreSQL local.
- **Credenciales Google OAuth** (y opcionalmente WeChat 开放平台) para login real. Para tests E2E existe bypass controlado por `E2E=1`.

## Instalación

1. **Instalar dependencias**

   ```bash
   npm ci
   ```

2. **Configurar variables de entorno**

   ```bash
   cp .env.example .env
   ```

   Edita `.env` con tus valores. Como mínimo define `DATABASE_URL`, `AUTH_SECRET` y credenciales Google OAuth (o WeChat) para usar login real.

3. **Generar `AUTH_SECRET`**

   ```bash
   openssl rand -base64 32
   ```

   Pega el valor en `AUTH_SECRET`.

4. **Levantar PostgreSQL**

   ```bash
   docker compose up -d postgres
   ```

   > El comando asume un servicio `postgres` en Docker Compose. Si no usas Compose, apunta `DATABASE_URL` a una instancia PostgreSQL 16 disponible.

5. **Aplicar schema y seed**

   ```bash
   npm run db:push
   npm run db:seed
   ```

   `db:push` sincroniza el schema Prisma. `db:seed` es idempotente y carga datos de ejemplo (usuarios, empresas, misión publicada, agenda, directivas, anuncios, reuniones, chat e interacciones).

6. **Iniciar en desarrollo**

   ```bash
   npm run dev
   ```

   App: [http://localhost:3000](http://localhost:3000). El servidor Socket.io se inicia en el mismo proceso Node cuando `NEXT_RUNTIME=nodejs` (puerto `SOCKET_PORT`, por defecto `3001`).

## Variables de entorno

Valores de ejemplo tomados de `.env.example`. Las variables marcadas como **secreta** no deben commitearse ni exponerse al cliente.

| Variable | Descripción | Ejemplo | Secreta |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | URL pública base de la app. | `http://localhost:3000` | No |
| `SOCKET_PORT` | Puerto del servidor Socket.io embebido. | `3001` | No |
| `NEXT_PUBLIC_SOCKET_URL` | URL pública del socket usada por el cliente. | `http://localhost:3001` | No |
| `DATABASE_URL` | Conexión PostgreSQL principal (Prisma). | `postgresql://citac:citac@localhost:5432/portal_citac?schema=public` | Sí |
| `TEST_DATABASE_URL` | Conexión PostgreSQL para tests de integración. | `postgresql://citac:citac@localhost:5432/portal_citac_test?schema=public` | Sí |
| `AUTH_SECRET` | Secreto HS256 para NextAuth/JWT propios. Generar con `openssl rand -base64 32`. | `<base64-32-bytes>` | Sí |
| `AUTH_URL` | URL base usada por NextAuth. | `http://localhost:3000` | No |
| `GOOGLE_CLIENT_ID` | Client ID de Google OAuth. | `xxxx.apps.googleusercontent.com` | No* |
| `GOOGLE_CLIENT_SECRET` | Client Secret de Google OAuth. | `GOCSPX-...` | Sí |
| `GOOGLE_REDIRECT_URI` | Callback OAuth de Google. | `http://localhost:3000/api/auth/callback/google` | No |
| `WECHAT_ID` | App ID de WeChat 开放平台 (网站应用). | `wx...` | No* |
| `WECHAT_SECRET` | App Secret de WeChat 开放平台. | `...` | Sí |
| `S3_ENDPOINT` | Endpoint S3-compatible. | `http://localhost:9000` | No |
| `S3_REGION` | Región S3/R2. | `auto` | No |
| `S3_ACCESS_KEY_ID` | Access key del storage. | `minioadmin` | Sí |
| `S3_SECRET_ACCESS_KEY` | Secret key del storage. | `minioadmin` | Sí |
| `S3_BUCKET` | Bucket donde se guardan adjuntos/archivos. | `citac` | No |
| `NEXT_PUBLIC_CDN_URL` | URL pública/CDN para archivos. | `http://localhost:9000/citac` | No |
| `JITSI_BASE_URL` | Base URL del servidor Jitsi usada por el backend para armar las URLs de reunión. | `https://meet.jit.si` (público) / `http://localhost:8000` (docker compose) / `https://meet.citac.ar` (self-hosted) | No |
| `JITSI_USE_JWT` | Adjunta el JWT del portal a la URL de ingreso. Solo para self-hosted configurado para aceptarlo; el servidor público lo ignora. | `0` | No |
| `JITSI_API_KEY` | API key Jitsi, si aplica (self-hosted). | *(vacío en ejemplo)* | Sí |
| `JITSI_API_SECRET` | API secret Jitsi, si aplica (self-hosted). | *(vacío en ejemplo)* | Sí |
| `RATE_LIMIT_AUTH` | Límite de requests por ventana para endpoints auth. | `10` | No |
| `RATE_LIMIT_API` | Límite de requests por ventana para endpoints API. | `100` | No |
| `E2E` | Bypass de auth usado por tests E2E (`1` activa cookies `e2e_email/e2e_role`). No usar en producción. | `1` | Sí (control sensible) |
| `DEV_LOGIN` | Muestra el acceso local por roles en `/login`. Solo se aplica fuera de producción. | `1` | No |

\* `GOOGLE_CLIENT_ID` no es secreto criptográfico, pero debe corresponder al proyecto OAuth correcto.

### Videoconferencias

El portal usa **Jitsi público** (`https://meet.jit.si`) por defecto: no hay que levantar el stack de docker ni configurar credenciales. Al tocar **Unirse**, el endpoint `POST /api/v1/meetings/:id/join` devuelve una URL con un nombre de sala aleatorio y abre el navegador.

- **El enlace es el control de acceso**: en Jitsi público cualquier persona que lo tenga puede entrar, sin importar su rol en el portal. No compartas el link fuera de la misión; el RBAC sí protege quién puede *generar* el link.
- **No se envía el JWT interno** a `meet.jit.si` porque ese servidor no lo reconoce. El token se emite igual para auditoría y para instancias propias.
- Para usar un Jitsi self-hosted, seteá `JITSI_BASE_URL` (por ejemplo `http://localhost:8000` con `docker compose up -d jitsi-web prosody jvb`) y, solo si esa instancia está configurada para aceptar el token del portal, `JITSI_USE_JWT=1`.

## Comandos principales

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia Next.js en desarrollo. |
| `npm run build` | Genera Prisma Client y build de producción. |
| `npm run start` | Inicia servidor Next.js en producción. |
| `npm run lint` | Ejecuta ESLint (`next lint`). |
| `npm run typecheck` | Verifica tipos con TypeScript sin emitir. |
| `npm run test` | Ejecuta todos los tests Vitest configurados. |
| `npm run test:unit` | Ejecuta tests unitarios (`tests/unit`). |
| `npm run test:integration` | Prepara BD de test (`tsx tests/db-setup.ts`) y ejecuta integración. |
| `npm run test:e2e` | Ejecuta Playwright E2E. |
| `npm run db:generate` | Genera Prisma Client. |
| `npm run db:migrate` | Crea/aplica migraciones en desarrollo. |
| `npm run db:push` | Sincroniza schema sin migración. |
| `npm run db:seed` | Ejecuta semilla (`prisma/seed.ts`). |
| `npm run db:studio` | Abre Prisma Studio. |

## Estructura de carpetas

```text
.
├── app/                    # App Router: páginas, layouts y route handlers API
│   └── api/v1/             # Endpoints REST v1 (Next route files -> registry)
├── components/             # UI y componentes de dominio
├── lib/                    # Lógica compartida: auth, rbac, api, chat, socket, etc.
│   ├── api/                # Errores, helpers, registry y handlers REST
│   └── socket/             # Servidor Socket.io
├── messages/               # Traducciones next-intl (es.json, zh-CN.json)
├── prisma/                 # schema.prisma, seed.ts y seeds parciales
├── tests/
│   ├── unit/               # 5 tests unitarios (Vitest)
│   ├── integration/        # 9 tests de integración (Vitest + Express bridge)
│   └── e2e/                # 6 specs E2E (Playwright; 2 proyectos: chromium/mobile)
├── app.ts                  # Bridge Express para tests de integración
├── auth.ts                 # Configuración NextAuth v5 (Google + WeChat OAuth)
├── instrumentation.ts      # Arranque Socket.io en runtime Node
├── middleware.ts           # Locale por cookie + guards de auth
└── .env.example            # Variables de entorno de ejemplo
```

## API REST v1

La API vive bajo `/api/v1`. Los route handlers de Next delegan en `lib/api/registry.ts`, que también es usado por la app Express de tests (`app.ts`) para ejercitar el mismo código.

### Autenticación

- **Proveedores**: Google OAuth y WeChat (网站应用, login por QR). El botón de WeChat siempre se muestra en `/login`; si `WECHAT_ID`/`WECHAT_SECRET` no están configurados, el login falla igual que el de Google.
- **Identidad**: cada login crea/vincula una fila `Account(provider, providerAccountId)`: Google → `providerAccountId` = email; WeChat → `providerAccountId` = `unionid`. `User.email` es opcional (null para usuarios de WeChat).
- **WeChat 开放平台**: crear una 网站应用 (Website App) en [open.weixin.qq.com](https://open.weixin.qq.com), registrar el callback `https://<dominio>/api/auth/callback/wechat` y copiar App ID / App Secret a `WECHAT_ID` / `WECHAT_SECRET`. Requiere cuenta verificada (主体) en la plataforma.
- **Sesión web**: cookie NextAuth v5 (`authjs.session-token` / `__Secure-authjs.session-token`).
- **Bearer JWT**: `Authorization: Bearer <access_token>` con JWT HS256 firmado con `AUTH_SECRET`.
- `POST /api/v1/auth/token` emite un access token de 1h para el cliente autenticado (útil para socket handshake).
- `POST /api/v1/auth/refresh` rota refresh token y devuelve nuevo access/refresh.

### Paginación

Los endpoints paginados usan cursor sobre `createdAt desc, id desc`:

- Query params: `cursor` (opcional), `limit` (1–100, default 20).
- Respuesta: `{ data, next_cursor, total }`.
- `next_cursor` es un cursor base64url opaco; pásalo tal cual en la siguiente request.

### Formato de errores

Todos los errores siguen el formato:

```json
{
  "error": {
    "code": "VALIDATION",
    "message": "Invalid data.",
    "message_zh": "数据无效。",
    "details": {}
  }
}
```

Códigos comunes: `UNAUTHORIZED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404), `VALIDATION` (400), `RATE_LIMITED` (429), `INTERNAL` (500).

### Rate limit

- Rate limit **in-memory**, ventana fija de 60s.
- Límites por defecto: `RATE_LIMIT_AUTH=10`, `RATE_LIMIT_API=100`.
- Clave por usuario/IP + método + pathname.
- En respuestas limitadas se incluye `Retry-After`; cuando aplica, `X-RateLimit-Remaining`.

### RBAC

Roles: `admin`, `participante_ar`, `participante_cn`, `viewer`.

- `admin`: acceso total, incluye `/admin/*`.
- `participante_ar` / `participante_cn`: acceso a rutas no admin según reglas de dominio.
- `viewer`: rutas públicas de lectura permitidas (`/`, `/companies`, `/directives`, `/announcements`, `/missions`, `/meetings`).
- Reglas de dominio relevantes:
  - Crear reunión: `admin` o `participante_ar`.
  - Gestionar empresa/productos: `admin` o `participante_cn` dueño.
  - Chat por canal: acceso según participación confirmada en misión, tipo de canal, ownership e interacciones.

### Auditoría y webhooks

- Acciones relevantes escriben `AuditLog` (best-effort: no bloquea la operación principal si falla el log).
- Webhooks salientes: eventos como `mission.published`, `participant.confirmed`, `meeting.started`.
- Firma de entrega: `X-CITAC-Signature: sha256=<hmac_sha256(body, secret)>`.

### Ejemplos curl

Obtener usuario actual con Bearer JWT:

```bash
curl -sS http://localhost:3000/api/v1/auth/me \
  -H "Authorization: Bearer <ACCESS_JWT>"
```

Listar misiones usando cookie de sesión NextAuth:

```bash
curl -sS http://localhost:3000/api/v1/missions?limit=20 \
  -H "Cookie: authjs.session-token=<SESSION_JWT>"
```

Crear empresa (participante CN/admin):

```bash
curl -sS -X POST http://localhost:3000/api/v1/companies \
  -H "Authorization: Bearer <ACCESS_JWT>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Tech Co",
    "nameZh": "科技公司",
    "sector": "IA",
    "website": "https://example.com"
  }'
```

Enviar mensaje a canal:

```bash
curl -sS -X POST http://localhost:3000/api/v1/channels/<CHANNEL_ID>/messages \
  -H "Authorization: Bearer <ACCESS_JWT>" \
  -H "Content-Type: application/json" \
  -d '{"body":"Hola desde la API"}'
```

## Internacionalización y decisiones técnicas

- **Locale por cookie**: `citac_locale` (`es` | `zh-CN`), sin prefijo de URL. `middleware.ts` la fija desde `Accept-Language` si falta.
- **Fallback ZH→ES**: `resolveField/resolveContent` devuelve el campo ZH si existe y el locale es `zh-CN`; si no, cae al campo ES.
- **Agenda/horarios**: la operación en China se considera en **UTC+8** para la experiencia de agenda.
- **Chat sin traducir**: los mensajes de chat se almacenan y muestran como fueron enviados; no se traducen automáticamente.
- **JWT HS256**: NextAuth usa sesión JWT firmada con `AUTH_SECRET`; la API también verifica Bearer JWT HS256 con el mismo secreto. Esto permite validar sesión en Next y en el bridge Express sin `next/headers`.
- **Socket en instrumentation**: `instrumentation.ts` arranca Socket.io en runtime Node, mismo proceso que Next.js, con auth por `auth.token` (access JWT).
- **Rate limit in-memory**: simple y suficiente para instancia única; en despliegues multi-instancia se debe reemplazar por almacenamiento compartido (ej. Redis).
- **Express test bridge**: `app.ts` monta `lib/api/registry.ts` en Express para tests de integración, convirtiendo Request/Response Web Standard.

## Tests

- **Unitarios (Vitest, 5)**: agenda, chat-access, i18n, jwt, rbac.
- **Integración (Vitest + Express bridge, 9)**: auth, missions, companies, contacts, directives, announcements, meetings, agenda, chat. Usan `TEST_DATABASE_URL`, `tests/db-setup.ts` y helpers con JWT Bearer.
- **E2E (Playwright, 6 specs)**: landing, login, dashboard, missions; proyectos `chromium` y `mobile` en `playwright.config.ts`.

### E2E y bypass de auth

Los E2E arrancan el servidor con `E2E=1`. En ese modo:

- `middleware.ts`, `lib/auth.ts` y `lib/server.ts` aceptan cookies `e2e_email` y `e2e_role`.
- Los helpers E2E siembran datos deterministas en la BD configurada por `DATABASE_URL`.
- **No habilitar `E2E=1` en producción**.

Sin credenciales de Google, abrí **http://localhost:3000/login** y usá los botones **Acceso local (sin Google)**: `administrador`, `participante AR`, `participante CN` o `viewer`. `DEV_LOGIN=1` muestra el panel solo en desarrollo; `E2E=1` lo habilita también con el build de producción que usa Playwright. El panel fija las cookies de bypass y redirige a `/dashboard` (o al parámetro `from`). Está en español y chino según el locale activo. Ninguno de los dos flags debe usarse en un despliegue real.

Si preferís hacerlo a mano desde la consola del navegador:

```js
document.cookie = 'e2e_email=maria.gomez@empresaar.com; path=/';
document.cookie = 'e2e_role=participante_ar; path=/';
document.cookie = 'citac_locale=es; path=/'; // o zh-CN
```

Para usar login real, configurá `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` y arrancá sin `E2E=1` (podés dejar `DEV_LOGIN=1` si querés mantener el panel disponible).

### Perfil de usuario

Cada usuario puede editar sus datos en **http://localhost:3000/profile** (menú del avatar → **Perfil**): nombre, organización, tipo de organización y país, con los valores actuales precargados. Los cambios se guardan con `PATCH /api/v1/auth/me` y quedan auditados.

Email y rol se muestran como solo lectura: el email viene de Google OAuth y el rol lo cambia un administrador en `/admin/users`. `/onboarding` sigue siendo el formulario de alta inicial para usuarios nuevos.

### Edición de misiones y anuncios

Solo `admin` puede editarlos desde la interfaz:

- **Misión**: abrí el detalle en `/missions/:id` → **Editar misión**. Se precargan nombre (ES/ZH), descripción (ES/ZH), fechas y ciudades. Guarda con `PATCH /api/v1/missions/:id`.
- **Anuncio**: en `/announcements`, botón **Editar** de cada anuncio. Se precargan título (ES/ZH), contenido (ES/ZH) y misión asociada. Guarda con `PATCH /api/v1/announcements/:id`.

Ambos cambios quedan auditados y se reflejan en español y chino según el idioma activo.

### Directorio público de empresas

**http://localhost:3000/empresas** es público (no requiere login) y muestra dos columnas:

- **Empresas argentinas en misiones**: empresas con `country = AR` vinculadas a una misión publicada o finalizada (`MissionCompany`).
- **Empresas chinas en B2B**: empresas con `country = CN` que tienen al menos una `ContactInteraction` registrada.

Se accede desde el menú público o desde el CTA **Ver empresas participantes** de la landing. Está en español y chino. No expone emails ni teléfonos de contacto. Para que una empresa aparezca en la columna argentina, cargala desde `/companies` con país **Argentina** y vinculala a una misión; la semilla local ya incluye una empresa AR de ejemplo.

## Despliegue

### Recomendado para producción

- **App Next.js**: Vercel o host Node compatible.
- **PostgreSQL**: servicio administrado externo.
- **Storage**: S3/R2/MinIO con credenciales y bucket configurados.
- **Jitsi**: instancia self-hosted o proveedor externo.
- **Socket**: servicio Node dedicado/persistente.

### Nota importante sobre Socket.io

Vercel serverless no soporta conexiones Socket.io persistentes en funciones serverless. El código actual arranca Socket.io en el mismo proceso Node (`instrumentation.ts` + `lib/socket/server.ts`), lo cual es ideal para:

- desarrollo local;
- despliegue Node tradicional;
- Docker/VM/Railway/Render con proceso persistente.

En producción serverless, despliega el socket por separado o apunta `NEXT_PUBLIC_SOCKET_URL` a un servicio Node dedicado que ejecute el gateway/socket con el mismo contrato de eventos y autenticación JWT.

### CI

El workflow está en `.github/workflows/ci.yml`. El job `quality` ejecuta, en orden, lint, typecheck, tests unitarios, tests de integración (con PostgreSQL 16 como servicio) y build. El job `e2e` instala Chromium y WebKit y ejecuta Playwright con `E2E=1`; es no bloqueante. El job `deploy` publica en Vercel solo en push a `main` cuando están configurados `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`.

## Limitaciones conocidas

- **Rate limit in-memory**: no se comparte entre instancias/restarts; usar Redis u otro store compartido para escalar horizontalmente.
- **Socket embebido**: no apto para Vercel serverless sin extracción a servicio persistente.
- **Servicios locales opcionales**: `docker-compose.yml` incluye PostgreSQL, Jitsi y MinIO (bajo el profile `minio`); en producción se esperan servicios externos administrados.
- **Storage/Jitsi externos**: requieren configuración real de credenciales/endpoints; en local se pueden usar servicios compatibles.
- **E2E bypass**: depende de `E2E=1`; es una facilidad de testing, no un mecanismo de auth de producción.
- **Tests de integración**: requieren PostgreSQL accesible y `TEST_DATABASE_URL`.

## Licencia / propiedad

Uso interno del proyecto CITAC salvo indicación contraria del repositorio propietario.