import { z } from 'zod';

// ─── comunes ────────────────────────────────────────────────────────────────

export const dateStr = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const timeStr = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Expected HH:MM (24h)');

export const paginationQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional()
});

// ─── auth ───────────────────────────────────────────────────────────────────

export const onboardingSchema = z.object({
  name: z.string().min(2).max(120),
  orgName: z.string().max(160).optional().nullable(),
  orgType: z
    .enum(['empresa', 'universidad', 'organismo', 'centro_investigacion'])
    .optional()
    .nullable(),
  country: z.enum(['AR', 'CN']).default('AR')
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20)
});

// ─── misiones ───────────────────────────────────────────────────────────────

export const missionCreateSchema = z.object({
  name: z.string().min(3).max(160),
  nameZh: z.string().max(160).optional().nullable(),
  description: z.string().max(4000).optional().nullable(),
  descriptionZh: z.string().max(4000).optional().nullable(),
  startDate: dateStr,
  endDate: dateStr,
  cities: z.array(z.string().min(1)).min(1).max(10)
});

export const missionUpdateSchema = missionCreateSchema.partial();

export const inviteParticipantSchema = z.object({
  email: z.string().email().max(200)
});

// ─── agenda ─────────────────────────────────────────────────────────────────

export const agendaDayCreateSchema = z.object({
  date: dateStr,
  city: z.string().min(1).max(80),
  title: z.string().min(1).max(160),
  titleZh: z.string().max(160).optional().nullable(),
  notes: z.string().max(4000).optional().nullable(),
  notesZh: z.string().max(4000).optional().nullable()
});

export const agendaDayUpdateSchema = agendaDayCreateSchema.partial();

export const activityCreateSchema = z.object({
  dayId: z.string().min(1),
  startTime: timeStr,
  endTime: timeStr,
  title: z.string().min(1).max(200),
  titleZh: z.string().max(200).optional().nullable(),
  description: z.string().max(4000).optional().nullable(),
  descriptionZh: z.string().max(4000).optional().nullable(),
  location: z.string().max(200).optional().nullable(),
  locationZh: z.string().max(200).optional().nullable(),
  type: z.enum([
    'visita_empresa',
    'reunion_b2b',
    'feria',
    'foro',
    'cultural',
    'traslado',
    'libre',
    'almuerzo',
    'cena',
    'vuelo'
  ]),
  companyId: z.string().optional().nullable(),
  required: z.boolean().optional(),
  notes: z.string().max(4000).optional().nullable(),
  notesZh: z.string().max(4000).optional().nullable(),
  videoMeetingId: z.string().optional().nullable()
});

export const activityUpdateSchema = activityCreateSchema
  .omit({ dayId: true })
  .partial();

// ─── empresas y productos ───────────────────────────────────────────────────

export const companyCreateSchema = z.object({
  name: z.string().min(2).max(160),
  nameZh: z.string().max(160).optional().nullable(),
  sector: z.string().max(120).optional().nullable(),
  description: z.string().max(8000).optional().nullable(),
  descriptionZh: z.string().max(8000).optional().nullable(),
  website: z.string().url().max(300).optional().nullable(),
  contactEmail: z.string().email().max(200).optional().nullable(),
  contactPhone: z.string().max(40).optional().nullable(),
  logoUrl: z.string().max(500).optional().nullable(),
  country: z.enum(['AR', 'CN']).optional()
});

export const companyUpdateSchema = companyCreateSchema.partial();

export const productCreateSchema = z.object({
  name: z.string().min(1).max(200),
  nameZh: z.string().max(200).optional().nullable(),
  description: z.string().max(8000).optional().nullable(),
  descriptionZh: z.string().max(8000).optional().nullable(),
  category: z.string().max(120).optional().nullable(),
  imageUrl: z.string().max(500).optional().nullable(),
  datasheetUrl: z.string().max(500).optional().nullable(),
  priceRange: z.string().max(120).optional().nullable()
});

export const productUpdateSchema = productCreateSchema.partial();

// ─── contactos / interacciones ──────────────────────────────────────────────
// Flujo B2B simple: máximo 3 campos obligatorios (empresa, tipo, resumen).

export const interactionCreateSchema = z.object({
  companyId: z.string().min(1),
  type: z.enum(['reunion', 'email', 'telefono', 'whatsapp', 'feria', 'otro']),
  summary: z.string().min(3).max(4000),
  date: dateStr.optional(),
  summaryZh: z.string().max(4000).optional().nullable(),
  followUpNeeded: z.boolean().optional(),
  followUpDate: dateStr.optional().nullable(),
  notes: z.string().max(8000).optional().nullable(),
  missionId: z.string().optional().nullable()
});

export const interactionUpdateSchema = interactionCreateSchema.partial();

// ─── directivas ─────────────────────────────────────────────────────────────

export const directiveCreateSchema = z.object({
  title: z.string().min(3).max(200),
  titleZh: z.string().max(200).optional().nullable(),
  category: z.enum(['normativa', 'cultural', 'comercial', 'legal', 'idioma']),
  contentMd: z.string().min(1).max(20000),
  contentMdZh: z.string().max(20000).optional().nullable()
});

export const directiveUpdateSchema = directiveCreateSchema.partial();

// ─── anuncios ───────────────────────────────────────────────────────────────

export const announcementCreateSchema = z.object({
  title: z.string().min(3).max(200),
  titleZh: z.string().max(200).optional().nullable(),
  content: z.string().min(1).max(20000),
  contentZh: z.string().max(20000).optional().nullable(),
  missionId: z.string().optional().nullable()
});

export const announcementUpdateSchema = announcementCreateSchema.partial();

// ─── reuniones ──────────────────────────────────────────────────────────────

export const meetingCreateSchema = z.object({
  title: z.string().min(3).max(200),
  titleZh: z.string().max(200).optional().nullable(),
  description: z.string().max(4000).optional().nullable(),
  descriptionZh: z.string().max(4000).optional().nullable(),
  scheduledStart: z.string().datetime({ offset: true }),
  scheduledEnd: z.string().datetime({ offset: true }),
  missionId: z.string().optional().nullable()
});

export const meetingUpdateSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  titleZh: z.string().max(200).optional().nullable(),
  description: z.string().max(4000).optional().nullable(),
  descriptionZh: z.string().max(4000).optional().nullable(),
  scheduledStart: z.string().datetime({ offset: true }).optional(),
  scheduledEnd: z.string().datetime({ offset: true }).optional(),
  status: z.enum(['scheduled', 'live', 'completed', 'cancelled']).optional()
});

export const meetingParticipantSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(['host', 'presenter', 'attendee']).default('attendee')
});

export const recordingSchema = z.object({
  recordingUrl: z.string().url().max(500)
});

// ─── chat ───────────────────────────────────────────────────────────────────

export const attachmentSchema = z.object({
  url: z.string().url(),
  name: z.string().min(1).max(255),
  size: z.number().int().positive()
});

export const messageCreateSchema = z.object({
  body: z.string().min(1).max(20000),
  replyTo: z.string().optional().nullable(),
  attachments: z.array(attachmentSchema).max(5).optional().nullable()
});

export const messageUpdateSchema = z.object({
  body: z.string().min(1).max(20000)
});

export const reactionSchema = z.object({
  emoji: z.enum(['👍', '✅', '🇦🇷', '🇨🇳']),
  action: z.enum(['add', 'remove']).default('add')
});

export const readAckSchema = z.object({
  messageId: z.string().min(1)
});

export const channelCreateSchema = z.object({
  name: z.string().min(2).max(80),
  nameZh: z.string().max(80).optional().nullable(),
  type: z.enum(['general', 'company', 'sector', 'dm']),
  companyId: z.string().optional().nullable(),
  sector: z.string().max(120).optional().nullable()
});

// ─── admin ──────────────────────────────────────────────────────────────────

export const userUpdateSchema = z.object({
  role: z.enum(['admin', 'participante_ar', 'participante_cn', 'viewer']).optional(),
  orgName: z.string().max(160).optional().nullable(),
  orgType: z
    .enum(['empresa', 'universidad', 'organismo', 'centro_investigacion'])
    .optional()
    .nullable(),
  country: z.enum(['AR', 'CN']).optional()
});

export const webhookCreateSchema = z.object({
  url: z.string().url().max(500),
  events: z.array(z.string().min(1)).min(1).max(20),
  secret: z.string().max(200).optional().nullable()
});
