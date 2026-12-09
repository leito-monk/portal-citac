
    # Portal B2B CITAC — Cluster de Innovación Tecnológica Argentina y China

    ## 1. Contexto del proyecto

    CITAC es un cluster de innovación tecnológica que conecta empresas, universidades,
    centros de investigación y organismos públicos de Argentina con sus pares en China.
    Se constituyó y lanzó el 20 de agosto de 2026. Organiza misiones tecnológicas
    con agendas día por día que incluyen visitas a empresas, foros B2B, ferias
    (CHTF), reuniones con gobiernos locales y actividades culturales.

    La primera misión es la **Misión Tecnológica a China 2026**: 15 días, 3 ciudades
    (Shanghai, Beijing, Shenzhen), del 17/11 (salida EZE) al 01/12 (llegada EZE),
    con participación en la China Hi-Tech Fair de Shenzhen.

    Necesito que construyas un **portal web B2B** donde:
    - Los participantes argentinos preparen y gestionen sus contactos con empresas chinas.
    - Las empresas chinas presenten sus productos/servicios en español y chino.
    - Los participantes accedan a directivas, normativa y guías de relación comercial
      con contrapartes chinas.
    - Los administradores de CITAC creen misiones, definan agendas día por día y
      gestionen participantes.
    - Los participantes mantengan reuniones virtuales pre-misión (videoconferencia).
    - Los participantes de la misma misión se comuniquen por chat interno.
    - Usa el look and feel de https://www.citac.ar

    ## 2. Stack tecnológico

    - **Frontend + Backend (full-stack):** Next.js 14+ (App Router) + TypeScript
      + Tailwind CSS + shadcn/ui. API Routes de Next.js para endpoints REST.
    - **Base de datos:** PostgreSQL con Prisma ORM.
    - **Autenticación:** NextAuth.js (Auth.js) v5 con proveedor OAuth 2.0 de Google.
    - **i18n:** next-intl con locales `es` (español) y `zh-CN` (chino simplificado).
      Todos los textos del UI en ambos idiomas.
    - **Tiempo real (chat):** socket.io (Node) integrado en el proceso Next.js
      (instrumentación en `instrumentation.ts`).
    - **Videoconferencia:** Jitsi Meet self-hosted (Docker) como opción principal.
      Alternativa: Daily.co (SaaS). SDK: `@jitsi/react` o `@daily-co/daily-js`.
    - **Almacenamiento de archivos:** S3-compatible (Cloudflare R2 o AWS S3) para
      logos, imágenes de productos, datasheets PDF, attachments de chat.
    - **Hosting:** Vercel (Next.js) + Railway/Fly.io (Jitsi + socket.io worker si
      se separa) + Neon/Supabase (Postgres). Para correrlo local armá un docker compose
    - **Testing:** Vitest (unit) + Playwright (E2E) + Supertest (integration API).

    ## 3. Roles y permisos (RBAC)

    | Rol | Descripción |
    |-----|-------------|
    | `admin` | Administrador CITAC. Crea misiones, agendas, gestiona usuarios, publica directivas, modera chat. |
    | `participante_ar` | Empresa/universidad/organismo argentino. Ve misiones a las que está inscripto, prepara contactos, registra interacciones, usa chat y video. |
    | `participante_cn` | Empresa china. Publica ficha de empresa y productos (ES + ZH), ve reuniones asignadas, usa chat. |
    | `viewer` | Solo lectura (invitados, prensa). |

    Implementar RBAC con middleware de Next.js (`middleware.ts`). El rol se asigna
    por el admin al crear/invitar al usuario. El email de Google OAuth es la clave
    de identidad.

    ## 4. Modelo de datos (entidades principales)

    ```prisma
    // Prisma schema (resumen)

    model User {
      id            String    @id @default(cuid())
      email         String    @unique
      name          String
      avatarUrl     String?
      role          Role      @default(viewer)
      orgName       String?
      orgType       OrgType?  // empresa | universidad | organismo | centro_investigacion
      country       Country   // AR | CN
      createdAt     DateTime  @default(now())
      updatedAt     DateTime  @updatedAt

      missions      MissionParticipant[]
      companies     Company[]
      interactions  ContactInteraction[]
      directives    Directive[]
      meetings      VideoMeeting[]
      meetingParts  VideoMeetingParticipant[]
      chatMessages  ChatMessage[]
      channelMembers ChatChannelMember[]
    }

    enum Role { admin participante_ar participante_cn viewer }
    enum OrgType { empresa universidad organismo centro_investigacion }
    enum Country { AR CN }

    model Mission {
      id            String    @id @default(cuid())
      name          String
      nameZh        String?
      description   String?
      descriptionZh String?
      startDate     DateTime  @db.Date
      endDate       DateTime  @db.Date
      cities        String[]  // ["Shanghai","Beijing","Shenzhen"]
      status        MissionStatus @default(draft)
      createdBy     String
      createdAt     DateTime  @default(now())

      participants  MissionParticipant[]
      agendaDays    AgendaDay[]
      companies     MissionCompany[]
      announcements Announcement[]
      chatChannels  ChatChannel[]
      meetings      VideoMeeting[]
    }

    enum MissionStatus { draft published completed }

    model MissionParticipant {
      id          String    @id @default(cuid())
      missionId   String
      userId      String
      status      ParticipantStatus @default(pending)
      invitedAt   DateTime  @default(now())
      confirmedAt DateTime?

      @@unique([missionId, userId])
    }

    enum ParticipantStatus { confirmed pending cancelled }

    model MissionCompany {
      id         String @id @default(cuid())
      missionId  String
      companyId  String
      @@unique([missionId, companyId])
    }

    model AgendaDay {
      id        String   @id @default(cuid())
      missionId String
      date      DateTime @db.Date
      city      String
      title     String
      titleZh   String?
      notes     String?
      notesZh   String?
      sortOrder Int      @default(0)

      activities AgendaActivity[]
    }

    model AgendaActivity {
      id          String   @id @default(cuid())
      agendaDayId String
      startTime   String   // "15:00"
      endTime     String   // "17:30"
      title       String
      titleZh     String?
      description String?
      descriptionZh String?
      location    String?
      locationZh  String?
      type        ActivityType
      companyId   String?
      required    Boolean  @default(false)
      notes       String?
      notesZh     String?
      videoMeetingId String?

      @@index([agendaDayId, startTime])
    }

    enum ActivityType {
      visita_empresa
      reunion_b2b
      feria
      foro
      cultural
      traslado
      libre
      almuerzo
      cena
      vuelo
    }

    model Company {
      id            String   @id @default(cuid())
      name          String
      nameZh        String?
      country       Country
      sector        String?
      description   String?
      descriptionZh String?
      website       String?
      contactEmail  String?
      contactPhone  String?
      logoUrl       String?
      createdBy     String
      createdAt     DateTime @default(now())

      products      Product[]
      interactions  ContactInteraction[]
      chatChannels  ChatChannel[]
    }

    model Product {
      id          String   @id @default(cuid())
      companyId   String
      name        String
      nameZh      String?
      description String?
      descriptionZh String?
      category    String?
      imageUrl    String?
      datasheetUrl String?
      priceRange  String?
      createdAt   DateTime @default(now())
    }

    model ContactInteraction {
      id              String   @id @default(cuid())
      userId          String
      companyId       String
      missionId       String?
      date            DateTime @db.Date
      type            InteractionType
      summary         String
      summaryZh       String?
      followUpNeeded  Boolean  @default(false)
      followUpDate    DateTime?
      notes           String?
      createdAt       DateTime @default(now())
      updatedAt       DateTime @updatedAt
    }

    enum InteractionType { reunion email telefono whatsapp feria otro }

    model Directive {
      id          String   @id @default(cuid())
      title       String
      titleZh     String?
      category    DirectiveCategory
      contentMd   String
      contentMdZh String?
      published   Boolean  @default(false)
      publishedAt DateTime?
      createdBy   String
      createdAt   DateTime @default(now())
    }

    enum DirectiveCategory { normativa cultural comercial legal idioma }

    model Announcement {
      id         String   @id @default(cuid())
      missionId  String?
      title      String
      titleZh    String?
      content    String
      contentZh  String?
      publishedAt DateTime @default(now())
      createdBy  String
    }

    model VideoMeeting {
      id              String   @id @default(cuid())
      missionId       String?
      title           String
      titleZh         String?
      description     String?
      descriptionZh   String?
      scheduledStart  DateTime
      scheduledEnd    DateTime
      jitsiRoom       String   @unique
      recordingUrl    String?
      status          MeetingStatus @default(scheduled)
      createdBy       String
      createdAt       DateTime @default(now())

      participants    VideoMeetingParticipant[]
    }

    enum MeetingStatus { scheduled live completed cancelled }

    model VideoMeetingParticipant {
      id         String   @id @default(cuid())
      meetingId  String
      userId     String
      role       MeetingRole @default(attendee)
      joinedAt   DateTime?
      leftAt     DateTime?
      muted      Boolean  @default(true)

      @@unique([meetingId, userId])
    }

    enum MeetingRole { host presenter attendee }

    model ChatChannel {
      id         String   @id @default(cuid())
      missionId  String
      name       String
      nameZh     String?
      type       ChannelType
      companyId  String?
      sector     String?
      createdBy  String
      createdAt  DateTime @default(now())

      members    ChatChannelMember[]
      messages   ChatMessage[]
    }

    enum ChannelType { general company sector dm }

    model ChatChannelMember {
      id                  String   @id @default(cuid())
      channelId           String
      userId              String
      role                ChannelRole @default(member)
      joinedAt            DateTime @default(now())
      lastReadMessageId   String?

      @@unique([channelId, userId])
    }

    enum ChannelRole { admin member }

    model ChatMessage {
      id          String   @id @default(cuid())
      channelId   String
      userId      String
      body        String   @db.Text
      attachments Json?    // [{url, filename, mime, size}]
      replyTo     String?
      reactions   Json?    // { "👍": ["usr_01","usr_02"], ... }
      createdAt   DateTime @default(now())
      editedAt    DateTime?
      deleted     Boolean  @default(false)

      @@index([channelId, createdAt])
    }
    ```

    ## 5. Funcionalidades por rol

    ### 5.1 — Autenticación y onboarding
    - Login con Google OAuth (botón "Ingresar con Google").
    - Al primer login, completar perfil: nombre, organización, tipo, país.
    - Si el email no está invitado a ninguna misión, mostrar "Solicitar acceso".
    - Selector de idioma (ES / 中文) persistente en cookie `citac_locale` +
      header `Accept-Language` como override por request.

    ### 5.2 — Participante argentino
    - **Dashboard de misión:** ver la misión a la que está inscripto, fechas,
      ciudades, estado.
    - **Agenda día por día:** vista tipo timeline por día. Cada actividad muestra
      hora, título (ES/ZH), ubicación, tipo, empresa asociada. Filtro por tipo
      (solo reuniones B2B, solo ferias, etc.).
    - **Preparación de contactos:**
      - Ver listado de empresas chinas participantes de la misión.
      - Ficha de empresa: descripción, sector, productos, contacto.
      - Botón "Preparar reunión" → crea un `ContactInteraction` con estado
        `preparacion`, permite escribir objetivos, preguntas, notas.
      - Antes de la misión: checklist de preparación (documentos a llevar,
        traducción de presentación, etc.) — se guarda en `ContactInteraction.notes`.
    - **Registro de interacciones:** post-reunión, registrar qué se habló,
      acuerdos, follow-ups.
    - **Directivas y guías:** sección de lectura con categorías (normativa
      comercial, cultura de negocios china, idioma básico, legal, etc.).
    - **Anuncios:** ver notificaciones del admin (cambios de agenda, recordatorios).
    - **Videoconferencias:** ver reuniones programadas, unirse, grabar (si es host).
    - **Chat interno:** canales de la misión, DM, archivos.

    ### 5.3 — Participante chino (empresa china)
    - **Ficha de empresa:** CRUD de nombre (ES + ZH), sector, descripción,
      logo, sitio web, contacto.
    - **Productos:** CRUD de productos con nombre ES/ZH, descripción ES/ZH,
      categoría, imagen, datasheet PDF.
    - **Agenda:** ver las actividades donde su empresa está invitada.
    - **Participantes argentinos:** ver quién se inscribió para reunirse con
      su empresa (solo nombre + organización, no email).
    - **Videoconferencias:** ver reuniones donde está invitado, unirse.
    - **Chat interno:** canales de la misión, DM.

    ### 5.4 — Administrador CITAC
    - **Gestión de misiones:**
      - Crear misión (nombre ES/ZH, fechas, ciudades, descripción).
      - Publicar / despublicar.
      - Invitar participantes (por email → se crea invitación; al aceptar con
        Google OAuth se asocia).
      - Ver lista de participantes y su estado.
    - **Agenda día por día:**
      - Crear días (fecha, ciudad, título).
      - Agregar actividades por día: hora inicio/fin, título ES/ZH, tipo,
        ubicación, empresa asociada (select desde Companies), notas.
      - Reordenar actividades (drag & drop).
      - Vista previa de cómo la ve el participante.
    - **Gestión de empresas chinas:**
      - Crear/editar empresas (si no se registran solas).
      - Asignar empresas a misiones.
    - **Directivas:**
      - Crear/editar/publishar directivas (Markdown, ES + ZH).
      - Categorías: normativa, cultural, comercial, legal, idioma.
    - **Anuncios:**
      - Publicar anuncios globales o por misión.
    - **Videoconferencias:**
      - Crear reuniones, invitar participantes, vincular a actividades de agenda.
      - Moderar grabaciones.
    - **Chat:**
      - Crear canales, moderar mensajes, ver todos los canales.
    - **Panel de métricas (simple):**
      - Nº de participantes por misión.
      - Nº de interacciones registradas.
      - Empresas chinas activas.
      - Reuniones programadas/completadas.
      - Mensajes de chat.

    ## 6. i18n — Requisitos específicos

    - Todos los campos de UI en `es` y `zh-CN`.
    - Los campos de contenido (descripciones, directivas) tienen versión ES y ZH
      separadas en BD.
    - El selector de idioma cambia el idioma del UI Y del contenido.
    - Si un campo ZH no está completado, mostrar el ES como fallback.
    - Fechas y horas: formato local de China (UTC+8) en la agenda, con nota
      "Hora local de China" / "中国当地时间".
    - Nombres de ciudades: Shanghai 上海, Beijing 北京, Shenzhen 深圳.
    - Cookie `citac_locale` = `es` | `zh-CN`. Header `Accept-Language` puede
      overridear por request (útil para API).
    - Los mensajes de chat NO se traducen: el usuario escribe en el idioma que
      elija. Solo la UI del chat (botones, placeholders) es bilingüe.

    ## 7. Estructura de páginas (rutas)

    ```
    /                          → Landing pública (qué es CITAC, próximas misiones)
    /login                     → Google OAuth
    /onboarding                → Completar perfil (primer login)
    /dashboard                 → Dashboard del usuario (según rol)

    /missions                  → Lista de misiones (participante)
    /missions/[id]             → Detalle de misión
    /missions/[id]/agenda      → Agenda día por día (timeline)
    /missions/[id]/companies   → Empresas chinas de la misión
    /missions/[id]/chat        → Chat de la misión (canales + mensajes)
    /missions/[id]/chat/[channel] → Canal específico

    /companies                 → Directorio de empresas chinas
    /companies/[id]            → Ficha de empresa + productos

    /contacts                  → Mis interacciones / contactos
    /contacts/new              → Registrar interacción

    /directives                → Listado de directivas
    /directives/[id]           → Detalle de directiva

    /announcements             → Anuncios

    /meetings                  → Lista de reuniones (propias + de misiones)
    /meetings/new              → Crear reunión (admin/host)
    /meetings/[id]             → Detalle + botón "Unirse"
    /meetings/[id]/join        → Redirección al iframe de video

    /admin                     → Panel admin (layout)
    /admin/missions            → CRUD misiones
    /admin/missions/[id]       → Editar misión
    /admin/missions/[id]/agenda→ Editor de agenda (días + actividades)
    /admin/companies           → CRUD empresas
    /admin/directives          → CRUD directivas
    /admin/announcements       → CRUD anuncios
    /admin/participants        → Gestión de participantes
    /admin/meetings            → CRUD reuniones
    /admin/metrics             → Dashboard de métricas
    ```

    ## 8. UI/UX — Directrices

    - **Tono:** profesional, sobrio, bilingüe. Paleta: azul oscuro (#1a2744) +
      rojo acento (#c0392b, guiño a la bandera china) + neutros grises.
    - **Tipografía:** Inter (ES) + Noto Sans SC (ZH).
    - **Componentes:** shadcn/ui (cards, tables, timeline, tabs, dialogs,
      command palette para búsqueda).
    - **Agenda:** vista tipo timeline vertical por día, con iconos por tipo de
      actividad (🏢 visita, 🤝 B2B, 🎪 feria, 🏛️ cultural, ✈️ traslado, 🍽️ almuerzo).
    - **Chat:** sidebar de canales + vista de mensajes tipo Slack. Burbujas,
      avatar, hora, attachments inline, reacciones, typing indicator.
    - **Video:** iframe de Jitsi/Daily embebido en la página de reunión.
      Botón "Unirse" grande. Indicador de estado (programada / en vivo / completada).
    - **Responsive:** mobile-first (muchos participantes usarán celular en China).
    - **Accesibilidad:** WCAG 2.1 AA.
    - **Idioma en UI:** toggle ES/中文 en el header, persistente.

    ## 9. Seguridad

    - OAuth 2.0 con Google (PKCE flow). No almacenar contraseñas.
    - JWT en httpOnly cookie (Next.js sessions).
    - RBAC en middleware: rutas `/admin/*` solo `admin`.
    - Rate limiting en endpoints de auth (10 req/min) y API general (100 req/min).
    - Validación de inputs en servidor (zod schemas en cada route handler).
    - CORS restringido al dominio del portal.
    - Logs de auditoría: quién creó/editó qué, cuándo (tabla `AuditLog`).
    - Archivos de chat: max 25 MB, tipos permitidos: pdf, png, jpg, docx, xlsx.
    - Jitsi: room names slugs únicos, token de acceso temporal (5 min) para unirse.

    ## 10. Entregables y criterios de aceptación

    1. **Repositorio Git** con estructura clara (monorepo Next.js + Prisma).
    2. **README.md** con instrucciones de setup local, variables de entorno,
       y cómo ejecutar tests.
    3. **Seed script** (`prisma/seed.ts`) que cree:
       - 1 admin, 3 participantes AR, 3 empresas CN con productos.
       - 1 misión "Misión Tecnológica a China 2026" con la agenda completa
         (17/11 al 01/12, Shanghai → Beijing → Shenzhen) — ver sección 11.
       - 3 directivas de ejemplo (una por categoría: cultural, comercial, legal).
       - 2 reuniones virtuales (una programada, una completada con grabación).
       - 2 canales de chat (general + 1 por empresa) con 5 mensajes de ejemplo.
       - 3 interacciones registradas.
    4. **Tests automatizados** — ver sección 16.
    5. **CI/CD:** GitHub Actions → lint → typecheck → test → build → deploy a Vercel.
    6. **Variables de entorno** documentadas en `.env.example`.

    ## 11. Seed — Agenda de la misión (basada en la agenda real)

    Usar esta estructura para el seed de la misión "Misión Tecnológica a China 2026":

    | Fecha | Ciudad | Actividades principales |
    |-------|--------|------------------------|
    | 17/11 | Buenos Aires | 14:30 Encuentro EZE · 17:45 Vuelo LH 511 → Frankfurt |
    | 18/11 | Frankfurt | 11:00 Llegada · 15:10 Vuelo LH 728 → Shanghai |
    | 19/11 | Shanghai | 10:05 Llegada PVG · 15:00-17:30 Visita Shanghai Data Exchange |
    | 20/11 | Shanghai | 10:00-11:30 Gobierno Qingpu · 14:00-16:00 StepFun AI |
    | 21/11 | Shanghai→Beijing | Tiempo libre · 19:55 Vuelo MU5195 → Beijing |
    | 22/11 | Beijing | 09:00-11:30 Ciudad Prohibida · 14:30-17:00 Visita empresa |
    | 23/11 | Beijing | 10:00-11:30 Yizhuang conducción autónoma · 13:30-17:00 Foro B2B · 18:30 Banquete |
    | 24/11 | Beijing→Shenzhen | 08:00-11:30 Gran Muralla Mutianyu · 18:30 Vuelo CA867 → Shenzhen |
    | 25/11 | Shenzhen | 09:30-12:00 DJI · 13:30-17:00 Huaqiangbei |
    | 26/11 | Shenzhen | 10:00-12:00 CHTF B2B · 14:30-16:30 Recorrida feria |
    | 27/11 | Shenzhen | 09:30-12:00 BYD Energy · 14:00-18:00 China Telecom · Cena |
    | 28/11 | Shenzhen→Shanghai | Mañana libre · 16:10 Vuelo CZ8205 → Shanghai |
    | 29/11 | Shanghai | Día libre |
    | 30/11 | Shanghai→FRA | 11:55 Vuelo LH 729 → Frankfurt · 22:05 LH 510 → EZE |
    | 01/12 | Buenos Aires | 07:55 Llegada Ezeiza |

    Cada fila es un `AgendaDay`; cada celda de actividades son `AgendaActivity`
    con sus horarios, tipo y ubicación. Las empresas asociadas (StepFun, DJI,
    BYD Energy, China Telecom, Shanghai Data Exchange) deben existir como
    `Company` en el seed.

    ## 12. Módulo de videoconferencia — Reuniones virtuales pre-misión

    ### 12.1 Objetivo
    Permitir que, antes de la misión presencial, los participantes argentinos
    mantengan reuniones virtuales con las empresas chinas para:
    - Presentar necesidades y capacidades.
    - Acordar agenda de reuniones 1:1 durante la misión.
    - Responder preguntas logísticas (documentos, traducción, etc.).
    - Hacer seguimiento post-misión.

    ### 12.2 Stack de video
    - **Proveedor:** Jitsi Meet (self-hosted en Docker, sin costo por minuto)
      como opción principal. Alternativa: Daily.co (SaaS, API REST + SDK JS).
    - **SDK frontend:** `@jitsi/react` o `@daily-co/daily-js` según elección.
    - **Grabación:** opcional, almacenada en S3/R2. Solo el host puede activar.
    - **Requisitos:** compartir pantalla, chat dentro de la llamada, grabación.

    ### 12.3 Funcionalidades

    | Acción | Quién | Detalle |
    |--------|-------|---------|
    | Crear reunión | admin, participante_ar (host) | Título ES/ZH, fecha/hora (UTC), descripción, participantes. |
    | Invitar | admin, host | Agregar usuarios por selección de participantes de la misión. |
    | Unirse | participante invitado | Botón "Unirse a la reunión" → token temporal → iframe Jitsi. |
    | Grabar | host | Toggle en la UI. Al terminar, URL de grabación se guarda en BD. |
    | Recordatorio | sistema | Email + notificación in-app 24 h y 1 h antes. |
    | Vincular a agenda | admin | Asignar `videoMeetingId` a una `AgendaActivity`. |

    ### 12.4 Integración con la agenda
    - Cada `AgendaActivity` de tipo `reunion_b2b` puede tener un campo
      `videoMeetingId` (nullable). Si existe, la UI muestra un botón
      "Reunión virtual" junto a la actividad.
    - El admin puede crear una reunión virtual y vincularla a una actividad
      de la agenda desde el editor de agenda.

    ## 13. Chat interno — Misión

    ### 13.1 Objetivo
    Canal de comunicación en tiempo real entre todos los participantes
    confirmados de una misión. Permite:
    - Coordinar logística (reunirse en el hotel, compartir ubicación).
    - Preguntas generales (horarios, transporte, Wi-Fi).
    - Canales temáticos por empresa o sector.
    - Mensajes directos (DM) entre dos participantes.

    ### 13.2 Stack
    - **Tiempo real:** socket.io (Node) integrado en el proceso Next.js.
    - **Persistencia:** PostgreSQL (tabla `ChatMessage`).
    - **Archivos:** upload a S3/R2, max 25 MB por archivo.
    - **Notificaciones:** in-app (badge de no leídos) + email digest opcional.

    ### 13.3 Reglas de acceso
    - Solo usuarios con `MissionParticipant.status = confirmed` en la misma
      misión pueden ver los canales de esa misión.
    - El canal `general` se crea automáticamente al publicar la misión.
    - Canales `company`: uno por empresa china participante. Solo miembros
      de esa empresa + participantes AR que tengan interacción con ella.
    - DM: solo entre dos usuarios. No visible para terceros.
    - El admin CITAC puede ver todos los canales (moderación).

    ### 13.4 Funcionalidades UI
    - Sidebar con lista de canales (icono + nombre ES/ZH + badge de no leídos).
    - Vista de mensajes: burbujas, avatar, nombre, hora, attachments inline.
    - Compositor: textarea + botón adjuntar + botón "Responder" (reply).
    - Reacciones: 👍 ✅ 🇦🇷 🇨🇳 (máx. 4 por mensaje).
    - Búsqueda de mensajes (full-text, ILIKE en Postgres).
    - Indicador "escribiendo…" (typing indicator, 3 s timeout).
    - Read receipts: doble check (visto) / azul (leído).
    - i18n: la UI del chat (botones, placeholders) en ES/ZH. Los mensajes
      se escriben en el idioma que el usuario elija (no se traduce).

    ### 13.5 WebSocket events

    | Evento (client → server) | Payload |
    |--------------------------|---------|
    | `message:send` | `{ channel_id, body, attachments[], reply_to? }` |
    | `message:edit` | `{ message_id, body }` |
    | `message:delete` | `{ message_id }` |
    | `typing:start` | `{ channel_id }` |
    | `typing:stop` | `{ channel_id }` |
    | `read:ack` | `{ channel_id, last_message_id }` |
    | `reaction:add` | `{ message_id, emoji }` |
    | `reaction:remove` | `{ message_id, emoji }` |

    | Evento (server → client) | Payload |
    |--------------------------|---------|
    | `message:new` | `{ message }` |
    | `message:edited` | `{ message_id, body, edited_at }` |
    | `message:deleted` | `{ message_id }` |
    | `typing` | `{ channel_id, user_id, name }` |
    | `read:update` | `{ channel_id, user_id, last_message_id }` |
    | `reaction:update` | `{ message_id, reactions: {emoji: [user_ids]} }` |

    ## 14. API REST v1

    ### 14.1 Convenciones generales

    - **Base URL:** `https://portal.citac.ar/api/v1`
    - **Auth:** `Authorization: Bearer <JWT>` (obtenido vía OAuth Google →
      exchange en `/api/v1/auth/token`).
    - **Content-Type:** `application/json` (excepto uploads: `multipart/form-data`).
    - **Idioma:** header `Accept-Language: es` | `zh-CN`. Afecta mensajes de
      error y campos `*_zh` que se devuelven.
    - **Paginación:** cursor-based.
      - Request: `?cursor=<opaque>&limit=20` (limit máx 100).
      - Response: `{ data: [...], next_cursor: "..." | null, total: 123 }`
    - **Errores:**
      ```json
      {
        "error": {
          "code": "VALIDATION_ERROR",
          "message": "El campo 'title' es obligatorio.",
          "message_zh": "字段 'title' 为必填项。",
          "details": [{ "field": "title", "issue": "required" }]
        }
      }
      ```
    - **Rate limiting:** 100 req/min por usuario. Header `X-RateLimit-Remaining`.
      429 con `Retry-After` si se excede.
    - **Versionado:** `/api/v1/...`. Breaking changes → `/api/v2/`.

    ### 14.2 Auth

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/auth/google` | Redirige a Google OAuth (302). |
    | GET | `/auth/google/callback` | Callback OAuth. Setea cookie de sesión. |
    | POST | `/auth/token` | Exchange de refresh token → `{ access_token, refresh_token, expires_in }`. |
    | POST | `/auth/logout` | Invalida sesión. |
    | GET | `/auth/me` | Perfil del usuario actual. |

    **GET /auth/me → 200**
    ```json
    {
      "id": "usr_01",
      "email": "maria@empresa.com.ar",
      "name": "María González",
      "avatar_url": "https://lh3.googleusercontent.com/...",
      "role": "participante_ar",
      "org_name": "TechNova Argentina",
      "org_type": "empresa",
      "country": "AR",
      "missions": [
        { "id": "mis_01", "name": "Misión Tecnológica a China 2026", "status": "confirmed" }
      ]
    }
    ```

    ### 14.3 Misiones

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/missions` | Lista de misiones (filtro: status). |
    | POST | `/missions` | Crear misión (admin). |
    | GET | `/missions/:id` | Detalle de misión. |
    | PATCH | `/missions/:id` | Actualizar misión (admin). |
    | DELETE | `/missions/:id` | Eliminar misión (admin, solo draft). |
    | POST | `/missions/:id/publish` | Publicar misión (admin). |
    | GET | `/missions/:id/participants` | Lista de participantes. |
    | POST | `/missions/:id/participants` | Invitar participante (admin). |
    | PATCH | `/missions/:id/participants/:uid` | Cambiar estado (confirmar/cancelar). |

    **POST /missions → 201**
    ```json
    {
      "name": "Misión Tecnológica a China 2026",
      "name_zh": "2026年阿根廷-中国技术使命",
      "description": "Misión de 15 días a Shanghai, Beijing y Shenzhen...",
      "description_zh": "为期15天的上海、北京和深圳技术使命...",
      "start_date": "2026-11-17",
      "end_date": "2026-12-01",
      "cities": ["Shanghai", "Beijing", "Shenzhen"],
      "status": "draft"
    }
    ```

    **POST /missions/:id/participants → 201**
    ```json
    {
      "email": "maria@empresa.com.ar",
      "org_name": "TechNova Argentina",
      "status": "pending",
      "invited_at": "2026-09-15T10:30:00Z"
    }
    ```

    ### 14.4 Agenda

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/missions/:id/agenda` | Agenda completa (días + actividades). |
    | POST | `/missions/:id/agenda/days` | Crear día (admin). |
    | PATCH | `/missions/:id/agenda/days/:dayId` | Actualizar día (admin). |
    | DELETE | `/missions/:id/agenda/days/:dayId` | Eliminar día (admin). |
    | POST | `/missions/:id/agenda/days/:dayId/activities` | Agregar actividad (admin). |
    | PATCH | `/missions/:id/agenda/activities/:actId` | Actualizar actividad (admin). |
    | DELETE | `/missions/:id/agenda/activities/:actId` | Eliminar actividad (admin). |
    | PUT | `/missions/:id/agenda/days/:dayId/activities/reorder` | Reordenar (admin). |

    **GET /missions/:id/agenda → 200**
    ```json
    {
      "mission_id": "mis_01",
      "days": [
        {
          "id": "day_01",
          "date": "2026-11-19",
          "city": "Shanghai",
          "title": "Shanghai Data Exchange",
          "title_zh": "上海数据交易所",
          "activities": [
            {
              "id": "act_01",
              "start_time": "15:00",
              "end_time": "17:30",
              "title": "Visita a Shanghai Data Exchange",
              "title_zh": "参观上海数据交易所",
              "type": "visita_empresa",
              "location": "Shanghai Data Exchange, Pudong",
              "location_zh": "上海数据交易所，浦东",
              "company_id": "cmp_01",
              "required": true,
              "video_meeting_id": null
            }
          ]
        }
      ]
    }
    ```

    **POST /missions/:id/agenda/days/:dayId/activities → 201**
    ```json
    {
      "start_time": "14:00",
      "end_time": "16:00",
      "title": "Visita a StepFun",
      "title_zh": "参观StepFun",
      "description": "Desarrollador de modelos de IA Step.",
      "description_zh": "Step AI模型开发商。",
      "type": "visita_empresa",
      "location": "StepFun HQ, Shanghai",
      "location_zh": "StepFun总部，上海",
      "company_id": "cmp_02",
      "required": true
    }
    ```

    **PUT .../reorder → 200**
    ```json
    { "activity_ids": ["act_03", "act_01", "act_02"] }
    ```

    ### 14.5 Empresas y productos

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/companies` | Directorio (filtros: sector, country, mission_id). |
    | POST | `/companies` | Crear empresa (admin, participante_cn). |
    | GET | `/companies/:id` | Ficha completa. |
    | PATCH | `/companies/:id` | Actualizar (owner o admin). |
    | GET | `/companies/:id/products` | Productos de la empresa. |
    | POST | `/companies/:id/products` | Crear producto (owner o admin). |
    | PATCH | `/companies/:id/products/:pid` | Actualizar producto. |
    | DELETE | `/companies/:id/products/:pid` | Eliminar producto. |

    **GET /companies?sector=ia&mission_id=mis_01 → 200**
    ```json
    {
      "data": [
        {
          "id": "cmp_02",
          "name": "StepFun",
          "name_zh": "阶跃星辰",
          "sector": "IA / Machine Learning",
          "description": "Desarrollador de modelos de IA Step...",
          "description_zh": "Step AI模型开发商...",
          "website": "https://stepfun.com",
          "logo_url": "https://cdn.citac.ar/logos/stepfun.png",
          "products_count": 3
        }
      ],
      "next_cursor": null,
      "total": 1
    }
    ```

    **POST /companies/:id/products → 201**
    ```json
    {
      "name": "Step 5 Preview",
      "name_zh": "Step 5 预览版",
      "description": "Modelo de lenguaje de última generación...",
      "description_zh": "最新一代大语言模型...",
      "category": "LLM",
      "image_url": "https://cdn.citac.ar/products/step5.png",
      "datasheet_url": "https://cdn.citac.ar/datasheets/step5.pdf"
    }
    ```

    ### 14.6 Contactos e interacciones

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/contacts` | Mis interacciones (filtros: mission_id, company_id, type). |
    | POST | `/contacts` | Registrar interacción. |
    | GET | `/contacts/:id` | Detalle. |
    | PATCH | `/contacts/:id` | Actualizar (follow-up, notas). |
    | DELETE | `/contacts/:id` | Eliminar (solo propio). |

    **POST /contacts → 201**
    ```json
    {
      "company_id": "cmp_02",
      "mission_id": "mis_01",
      "date": "2026-11-20",
      "type": "reunion",
      "summary": "Presentación de Step 5. Acordaron demo técnica en enero.",
      "summary_zh": "Step 5介绍。约定一月份进行技术演示。",
      "follow_up_needed": true,
      "follow_up_date": "2027-01-15"
    }
    ```

    **→ 201**
    ```json
    {
      "id": "int_01",
      "company_id": "cmp_02",
      "company_name": "StepFun",
      "company_name_zh": "阶跃星辰",
      "mission_id": "mis_01",
      "date": "2026-11-20",
      "type": "reunion",
      "summary": "Presentación de Step 5. Acordaron demo técnica en enero.",
      "follow_up_needed": true,
      "follow_up_date": "2027-01-15",
      "created_at": "2026-11-20T16:05:00Z"
    }
    ```

    ### 14.7 Directivas

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/directives` | Listado (filtros: category, published). |
    | GET | `/directives/:id` | Detalle (contenido Markdown). |
    | POST | `/directives` | Crear (admin). |
    | PATCH | `/directives/:id` | Actualizar (admin). |
    | POST | `/directives/:id/publish` | Publicar (admin). |
    | DELETE | `/directives/:id` | Eliminar (admin). |

    **GET /directives?category=comercial → 200**
    ```json
    {
      "data": [
        {
          "id": "dir_01",
          "title": "Normas de negociación con empresas chinas",
          "title_zh": "与中国企业谈判的规范",
          "category": "comercial",
          "excerpt": "En la cultura de negocios china, la relación (关系) es...",
          "excerpt_zh": "在中国商业文化中，关系是...",
          "published_at": "2026-09-01T00:00:00Z"
        }
      ],
      "next_cursor": null,
      "total": 1
    }
    ```

    **GET /directives/:id → 200**
    ```json
    {
      "id": "dir_01",
      "title": "Normas de negociación con empresas chinas",
      "title_zh": "与中国企业谈判的规范",
      "category": "comercial",
      "content_md": "## 关系 (Guānxi)\n\nEn la cultura de negocios china...",
      "content_md_zh": "## 关系\n\n在中国商业文化中...",
      "published_at": "2026-09-01T00:00:00Z"
    }
    ```

    ### 14.8 Anuncios

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/announcements` | Listado (filtro: mission_id). |
    | POST | `/announcements` | Crear (admin). |
    | PATCH | `/announcements/:id` | Actualizar (admin). |
    | DELETE | `/announcements/:id` | Eliminar (admin). |

    **POST /announcements → 201**
    ```json
    {
      "mission_id": "mis_01",
      "title": "Cambio de horario: Foro B2B pasa a 14:00",
      "title_zh": "时间变更：B2B论坛改为14:00",
      "content": "El Foro Empresarial China-Argentina del 23/11 comienza a las 14:00.",
      "content_zh": "11月23日中阿企业论坛改为14:00开始。"
    }
    ```

    ### 14.9 Videoconferencias

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/meetings` | Lista de reuniones (propias + misiones). |
    | POST | `/meetings` | Crear reunión (admin/host). |
    | GET | `/meetings/:id` | Detalle + participantes. |
    | PATCH | `/meetings/:id` | Actualizar (host/admin). |
    | POST | `/meetings/:id/participants` | Invitar (host/admin). |
    | POST | `/meetings/:id/join` | Obtener URL de join (token temporal 5 min). |
    | POST | `/meetings/:id/recording` | Activar/desactivar grabación (host). |
    | DELETE | `/meetings/:id` | Cancelar (host/admin). |

    **POST /meetings → 201**
    ```json
    {
      "mission_id": "mis_01",
      "title": "Preparación: Reunión con StepFun",
      "title_zh": "准备：与StepFun的会议",
      "description": "Presentar necesidades de IA y acordar agenda.",
      "description_zh": "介绍AI需求并确定议程。",
      "scheduled_start": "2026-11-10T14:00:00Z",
      "scheduled_end": "2026-11-10T15:00:00Z",
      "participant_ids": ["usr_02", "usr_05"]
    }
    ```

    **→ 201**
    ```json
    {
      "id": "mtg_01",
      "jitsi_room": "citac-mision2026-stepfun",
      "status": "scheduled",
      "scheduled_start": "2026-11-10T14:00:00Z",
      "participants": [
        { "user_id": "usr_01", "name": "María González", "role": "host" },
        { "user_id": "usr_02", "name": "Li Wei", "role": "attendee" }
      ]
    }
    ```

    **POST /meetings/:id/join → 200**
    ```json
    {
      "url": "https://meet.citac.ar/citac-mision2026-stepfun?token=eyJ...",
      "expires_in": 300
    }
    ```

    ### 14.10 Chat

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/chat/channels?mission_id=mis_01` | Canales de la misión. |
    | POST | `/chat/channels` | Crear canal (admin). |
    | GET | `/chat/channels/:id/messages?cursor=&limit=50` | Mensajes (paginación). |
    | POST | `/chat/channels/:id/messages` | Enviar mensaje. |
    | PATCH | `/chat/channels/:id/messages/:mid` | Editar (autor, 15 min). |
    | DELETE | `/chat/channels/:id/messages/:mid` | Eliminar (autor o admin). |
    | POST | `/chat/channels/:id/messages/:mid/reactions` | Agregar reacción. |
    | DELETE | `/chat/channels/:id/messages/:mid/reactions/:emoji` | Quitar reacción. |
    | POST | `/chat/attachments` | Upload de archivo (multipart, max 25 MB). |
    | GET | `/chat/channels/:id/members` | Miembros del canal. |

    **GET /chat/channels?mission_id=mis_01 → 200**
    ```json
    {
      "data": [
        {
          "id": "ch_01",
          "name": "General",
          "name_zh": "综合",
          "type": "general",
          "unread_count": 3,
          "last_message_at": "2026-11-15T09:22:00Z"
        },
        {
          "id": "ch_02",
          "name": "StepFun",
          "name_zh": "阶跃星辰",
          "type": "company",
          "company_id": "cmp_02",
          "unread_count": 0,
          "last_message_at": "2026-11-14T16:00:00Z"
        }
      ],
      "next_cursor": null,
      "total": 2
    }
    ```

    **POST /chat/channels/:id/messages → 201**
    ```json
    {
      "body": "Buenos días a todos. Mañana nos reunimos a las 9 en el lobby del hotel.",
      "attachments": [],
      "reply_to": null
    }
    ```

    **→ 201**
    ```json
    {
      "id": "msg_01",
      "channel_id": "ch_01",
      "user_id": "usr_01",
      "user_name": "María González",
      "user_avatar": "https://lh3.googleusercontent.com/...",
      "body": "Buenos días a todos. Mañana nos reunimos a las 9 en el lobby del hotel.",
      "attachments": [],
      "reactions": {},
      "created_at": "2026-11-15T09:22:00Z"
    }
    ```

    **POST /chat/attachments → 201** (multipart/form-data, campo `file`)
    ```json
    {
      "url": "https://cdn.citac.ar/chat/att_01.pdf",
      "filename": "presentacion_techNova.pdf",
      "mime": "application/pdf",
      "size": 2457600
    }
    ```

    ### 14.11 Admin — Métricas

    | Método | Ruta | Descripción |
    |--------|------|-------------|
    | GET | `/admin/metrics?mission_id=mis_01` | Dashboard de métricas. |

    **→ 200**
    ```json
    {
      "mission_id": "mis_01",
      "participants": { "total": 45, "confirmed": 38, "pending": 7 },
      "companies_cn": 12,
      "interactions": { "total": 67, "follow_up_pending": 14 },
      "meetings": { "scheduled": 3, "completed": 2 },
      "chat_messages": 342
    }
    ```

    ### 14.12 Webhooks (outbound, para integraciones futuras)

    | Evento | Payload |
    |--------|---------|
    | `mission.published` | `{ mission_id, name, start_date }` |
    | `participant.confirmed` | `{ mission_id, user_id, org_name }` |
    | `interaction.created` | `{ interaction_id, company_id, user_id, type }` |
    | `meeting.started` | `{ meeting_id, room, host_id }` |

    Configuración: `POST /admin/webhooks` con `{ url, secret, events[] }`.
    Firma: header `X-CITAC-Signature: sha256=<hmac>`.

    ## 15. Notas finales para el agente

    - Prioriza **funcionalidad sobre perfección visual** en la primera iteración.
    - El i18n no es opcional: cada string de UI debe estar en ES y ZH desde el
      inicio.
    - La agenda día por día es la **función central** del portal: debe ser
      intuitiva, filtrable y mobile-friendly.
    - El flujo "preparar contacto → reunión → registrar interacción → follow-up"
      es el core B2B: hazlo simple (máx. 3 campos obligatorios).
    - Si hay ambigüedad, asume la opción más simple y documenta la decisión.
    - Genera el código completo, no pseudocódigo. Cada archivo debe ser
      ejecutable.
    - Si el stack de video cambia de Jitsi a Daily.co, la API REST no cambia:
      solo el backend de `/meetings/:id/join` genera un token distinto.

    ## 16. Tests automatizados

    ### 16.1 Estructura de tests

    ```
    tests/
    ├── unit/
    │   ├── rbac.test.ts              → Permisos por rol
    │   ├── i18n-fallback.test.ts     → Fallback ES cuando ZH no existe
    │   ├── agenda-sort.test.ts       → Orden de actividades por hora
    │   ├── chat-access.test.ts       → Reglas de acceso a canales
    │   └── meeting-token.test.ts     → Generación y expiración de tokens
    ├── integration/
    │   ├── auth.test.ts              → Flujo OAuth mock, token exchange
    │   ├── missions.test.ts          → CRUD misión + participantes
    │   ├── agenda.test.ts            → CRUD días + actividades + reorder
    │   ├── companies.test.ts         → CRUD empresa + productos
    │   ├── contacts.test.ts          → CRUD interacciones
    │   ├── directives.test.ts        → CRUD + publish
    │   ├── meetings.test.ts          → CRUD + join token + recording
    │   ├── chat.test.ts              → Canales + mensajes + reacciones
    │   └── webhooks.test.ts          → Firma HMAC + delivery
    └── e2e/
        ├── auth-flow.spec.ts         → Login Google → onboarding → dashboard
        ├── agenda-view.spec.ts       → Ver agenda día por día (mobile + desktop)
        ├── contact-flow.spec.ts      → Preparar → registrar → follow-up
        ├── chat-flow.spec.ts         → Crear canal → enviar → reacción → read
        ├── meeting-flow.spec.ts      → Crear reunión → unirse → grabar
        └── admin-flow.spec.ts        → Crear misión → agenda → invitar → publicar
    ```

    ### 16.2 Unit tests (Vitest)

    ```typescript
    // tests/unit/rbac.test.ts
    import { describe, it, expect } from 'vitest';
    import { canAccess } from '@/lib/rbac';

    describe('RBAC', () => {
      it('admin puede acceder a /admin/missions', () => {
        expect(canAccess('admin', '/admin/missions')).toBe(true);
      });

      it('participante_ar NO puede acceder a /admin/missions', () => {
        expect(canAccess('participante_ar', '/admin/missions')).toBe(false);
      });

      it('participante_cn puede ver empresas de su misión', () => {
        expect(canAccess('participante_cn', '/missions/mis_01/companies')).toBe(true);
      });

      it('viewer solo puede leer directivas publicadas', () => {
        expect(canAccess('viewer', '/directives')).toBe(true);
        expect(canAccess('viewer', '/contacts/new')).toBe(false);
      });

      it('participante_ar no puede editar empresas de otro', () => {
        expect(canAccess('participante_ar', '/companies/cmp_02', { ownerId: 'usr_cn_01' })).toBe(false);
      });
    });
    ```

    ```typescript
    // tests/unit/i18n-fallback.test.ts
    import { describe, it, expect } from 'vitest';
    import { resolveContent } from '@/lib/i18n';

    describe('i18n fallback', () => {
      it('devuelve ZH si existe', () => {
        expect(resolveContent({ title: 'Visita', titleZh: '参观' }, 'zh-CN')).toBe('参观');
      });

      it('fallback a ES si ZH no existe', () => {
        expect(resolveContent({ title: 'Visita', titleZh: null }, 'zh-CN')).toBe('Visita');
      });

      it('devuelve ES si locale es es', () => {
        expect(resolveContent({ title: 'Visita', titleZh: '参观' }, 'es')).toBe('Visita');
      });
    });
    ```

    ```typescript
    // tests/unit/agenda-sort.test.ts
    import { describe, it, expect } from 'vitest';
    import { sortActivities } from '@/lib/agenda';

    describe('Agenda sort', () => {
      const activities = [
        { id: 'a3', start_time: '17:00' },
        { id: 'a1', start_time: '09:00' },
        { id: 'a2', start_time: '14:30' },
      ];

      it('ordena por start_time ascendente', () => {
        const sorted = sortActivities(activities);
        expect(sorted.map(a => a.id)).toEqual(['a1', 'a2', 'a3']);
      });

      it('estable: mantiene orden si misma hora', () => {
        const same = [
          { id: 'x', start_time: '10:00' },
          { id: 'y', start_time: '10:00' },
        ];
        const sorted = sortActivities(same);
        expect(sorted.map(a => a.id)).toEqual(['x', 'y']);
      });
    });
    ```

    ```typescript
    // tests/unit/chat-access.test.ts
    import { describe, it, expect } from 'vitest';
    import { canAccessChannel } from '@/lib/chat-access';

    describe('Chat access', () => {
      it('participante confirmado ve canal general', () => {
        expect(canAccessChannel({
          userRole: 'participante_ar',
          missionStatus: 'confirmed',
          channelType: 'general',
        })).toBe(true);
      });

      it('participante pendiente NO ve canales', () => {
        expect(canAccessChannel({
          userRole: 'participante_ar',
          missionStatus: 'pending',
          channelType: 'general',
        })).toBe(false);
      });

      it('admin ve todos los canales', () => {
        expect(canAccessChannel({
          userRole: 'admin',
          missionStatus: 'confirmed',
          channelType: 'company',
        })).toBe(true);
      });

      it('participante_cn ve canal de su empresa', () => {
        expect(canAccessChannel({
          userRole: 'participante_cn',
          missionStatus: 'confirmed',
          channelType: 'company',
          isChannelOwner: true,
        })).toBe(true);
      });
    });
    ```

    ### 16.3 Integration tests (Supertest + Prisma test DB)

    ```typescript
    // tests/integration/missions.test.ts
    import { describe, it, expect, beforeAll, afterAll } from 'vitest';
    import request from 'supertest';
    import { app } from '@/app';
    import { prisma } from '@/lib/prisma';

    describe('Missions API', () => {
      let adminToken: string;
      let missionId: string;

      beforeAll(async () => {
        // Setup: crear admin + token
        const admin = await prisma.user.create({
          data: { email: 'admin@citac.ar', name: 'Admin', role: 'admin' },
        });
        adminToken = await generateToken(admin.id);
      });

      afterAll(async () => {
        await prisma.$disconnect();
      });

      it('POST /missions crea misión (admin)', async () => {
        const res = await request(app)
          .post('/api/v1/missions')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            name: 'Misión Test 2027',
            name_zh: '2027年测试使命',
            start_date: '2027-03-01',
            end_date: '2027-03-15',
            cities: ['Shanghai'],
          });

        expect(res.status).toBe(201);
        expect(res.body.name).toBe('Misión Test 2027');
        expect(res.body.status).toBe('draft');
        missionId = res.body.id;
      });

      it('POST /missions falla sin auth', async () => {
        const res = await request(app)
          .post('/api/v1/missions')
          .send({ name: 'Hacker' });

        expect(res.status).toBe(401);
      });

      it('POST /missions falla si no es admin', async () => {
        const user = await prisma.user.create({
          data: { email: 'user@ar.com', name: 'User', role: 'participante_ar' },
        });
        const token = await generateToken(user.id);

        const res = await request(app)
          .post('/api/v1/missions')
          .set('Authorization', `Bearer ${token}`)
          .send({ name: 'No puedo' });

        expect(res.status).toBe(403);
      });

      it('POST /missions/:id/publish publica la misión', async () => {
        const res = await request(app)
          .post(`/api/v1/missions/${missionId}/publish`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('published');
      });

      it('POST /missions/:id/participants invita', async () => {
        const res = await request(app)
          .post(`/api/v1/missions/${missionId}/participants`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ email: 'nuevo@empresa.com.ar', org_name: 'Empresa X' });

        expect(res.status).toBe(201);
        expect(res.body.status).toBe('pending');
      });
    });
    ```

    ```typescript
    // tests/integration/agenda.test.ts
    import { describe, it, expect } from 'vitest';
    import request from 'supertest';
    import { app } from '@/app';

    describe('Agenda API', () => {
      // ... setup con adminToken, missionId, dayId

      it('POST activities crea actividad', async () => {
        const res = await request(app)
          .post(`/api/v1/missions/${missionId}/agenda/days/${dayId}/activities`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            start_time: '14:00',
            end_time: '16:00',
            title: 'Visita a StepFun',
            title_zh: '参观StepFun',
            type: 'visita_empresa',
            company_id: 'cmp_02',
          });

        expect(res.status).toBe(201);
        expect(res.body.title).toBe('Visita a StepFun');
      });

      it('PUT reorder reordena actividades', async () => {
        const res = await request(app)
          .put(`/api/v1/missions/${missionId}/agenda/days/${dayId}/activities/reorder`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ activity_ids: ['act_03', 'act_01', 'act_02'] });

        expect(res.status).toBe(200);
      });

      it('GET agenda devuelve días ordenados por fecha', async () => {
        const res = await request(app)
          .get(`/api/v1/missions/${missionId}/agenda`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        const dates = res.body.days.map(d => d.date);
        expect(dates).toEqual([...dates].sort());
      });

      it('DELETE activity elimina (admin)', async () => {
        const res = await request(app)
          .delete(`/api/v1/missions/${missionId}/agenda/activities/act_01`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(res.status).toBe(204);
      });
    });
    ```

    ```typescript
    // tests/integration/chat.test.ts
    import { describe, it, expect } from 'vitest';
    import request from 'supertest';
    import { app } from '@/app';

    describe('Chat API', () => {
      // ... setup: missionId, channelId, userToken, adminToken

      it('GET channels devuelve canales de la misión', async () => {
        const res = await request(app)
          .get(`/api/v1/chat/channels?mission_id=${missionId}`)
          .set('Authorization', `Bearer ${userToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data.length).toBeGreaterThanOrEqual(1);
        expect(res.body.data[0].type).toBe('general');
      });

      it('POST message envía mensaje', async () => {
        const res = await request(app)
          .post(`/api/v1/chat/channels/${channelId}/messages`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ body: 'Hola a todos', attachments: [] });

        expect(res.status).toBe(201);
        expect(res.body.body).toBe('Hola a todos');
        expect(res.body.user_id).toBeDefined();
      });

      it('POST message falla si body vacío', async () => {
        const res = await request(app)
          .post(`/api/v1/chat/channels/${channelId}/messages`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ body: '', attachments: [] });

        expect(res.status).toBe(422);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      });

      it('POST message falla si body > 4000 chars', async () => {
        const res = await request(app)
          .post(`/api/v1/chat/channels/${channelId}/messages`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ body: 'a'.repeat(4001), attachments: [] });

        expect(res.status).toBe(422);
      });

      it('PATCH message edita (autor, < 15 min)', async () => {
        const msg = await request(app)
          .post(`/api/v1/chat/channels/${channelId}/messages`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ body: 'Original' });

        const res = await request(app)
          .patch(`/api/v1/chat/channels/${channelId}/messages/${msg.body.id}`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ body: 'Editado' });

        expect(res.status).toBe(200);
        expect(res.body.body).toBe('Editado');
        expect(res.body.edited_at).not.toBeNull();
      });

      it('DELETE message elimina (soft delete)', async () => {
        const msg = await request(app)
          .post(`/api/v1/chat/channels/${channelId}/messages`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ body: 'A borrar' });

        const res = await request(app)
