import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, paginate, wrap, type Handler } from '../helpers';
import {
  meetingCreateSchema,
  meetingParticipantSchema,
  meetingUpdateSchema,
  recordingSchema
} from '@/lib/schemas';
import { logAudit } from '@/lib/audit';
import { buildJitsiUrl } from '@/lib/jitsi';
import { createJoinToken } from '@/lib/meeting-token';
import { canCreateMeeting } from '@/lib/rbac';
import { emitWebhook } from '@/lib/webhooks';
import { slugify } from '@/lib/utils';

/** GET /meetings — reuniones del usuario (todas para admin). */
export const list: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const where =
    ctx.user.role === 'admin'
      ? {}
      : {
          OR: [
            { createdBy: ctx.user.id },
            { participants: { some: { userId: ctx.user.id } } }
          ]
        };

  const result = await paginate(req, {
    where,
    findMany: (args) =>
      prisma.videoMeeting.findMany({
        ...args,
        include: {
          participants: {
            include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
            orderBy: { joinedAt: 'asc' }
          },
          mission: { select: { id: true, name: true, nameZh: true } }
        }
      }),
    count: (w) => prisma.videoMeeting.count({ where: w })
  });
  return Response.json(result);
};

/** POST /meetings — crea una reunión (admin, host AR o CN). */
export const create: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (!canCreateMeeting(ctx.user.role)) throw Errors.forbidden();
  const body = await parseBody(req, meetingCreateSchema);

  if (body.missionId) {
    const mission = await prisma.mission.findUnique({ where: { id: body.missionId } });
    if (!mission) throw Errors.notFound('Mission');
  }

  // Sala Jitsi única: slug + sufijo de 10 caracteres. En el servidor público
  // el nombre de la sala es la única barrera contra invitados no deseados.
  const base = slugify(body.title).slice(0, 40) || 'reunion';
  const suffix = Math.random().toString(36).slice(2).padEnd(10, '0').slice(0, 10);
  const jitsiRoom = `citac-${base}-${suffix}`;

  const meeting = await prisma.videoMeeting.create({
    data: {
      title: body.title,
      titleZh: body.titleZh ?? null,
      description: body.description ?? null,
      descriptionZh: body.descriptionZh ?? null,
      scheduledStart: new Date(body.scheduledStart),
      scheduledEnd: new Date(body.scheduledEnd),
      jitsiRoom,
      missionId: body.missionId ?? null,
      createdBy: ctx.user.id,
      participants: {
        create: { userId: ctx.user.id, role: 'host' }
      }
    }
  });

  await logAudit(ctx.user.id, 'meeting.created', 'videoMeeting', meeting.id);
  return Response.json({ meeting }, { status: 201 });
};

/** GET /meetings/:id — detalle con participantes. */
export const get: Handler = async (req, ctx) => {
  const user = ctx.user;
  if (!user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const meeting = await prisma.videoMeeting.findUnique({
    where: { id },
    include: {
      participants: {
        include: { user: { select: { id: true, name: true, email: true, avatarUrl: true } } },
        orderBy: { joinedAt: 'asc' }
      },
      mission: { select: { id: true, name: true, nameZh: true } }
    }
  });
  if (!meeting) throw Errors.notFound('Meeting');

  const isParticipant =
    meeting.createdBy === user.id ||
    meeting.participants.some((p) => p.userId === user.id);
  if (!isParticipant && user.role !== 'admin') throw Errors.forbidden();

  return Response.json({
    meeting: {
      ...meeting,
      jitsiUrl: buildJitsiUrl(meeting.jitsiRoom)
    }
  });
};

/** PATCH /meetings/:id — actualiza (host o admin). */
export const update: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const existing = await prisma.videoMeeting.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Meeting');
  if (existing.createdBy !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const body = await parseBody(req, meetingUpdateSchema);
  const data: Record<string, unknown> = {};
  if (body.title !== undefined) data.title = body.title;
  if (body.titleZh !== undefined) data.titleZh = body.titleZh;
  if (body.description !== undefined) data.description = body.description;
  if (body.descriptionZh !== undefined) data.descriptionZh = body.descriptionZh;
  if (body.scheduledStart !== undefined) data.scheduledStart = new Date(body.scheduledStart);
  if (body.scheduledEnd !== undefined) data.scheduledEnd = new Date(body.scheduledEnd);
  if (body.status !== undefined) data.status = body.status;

  const meeting = await prisma.videoMeeting.update({ where: { id }, data });
  await logAudit(ctx.user.id, 'meeting.updated', 'videoMeeting', id);
  return Response.json({ meeting });
};

/** DELETE /meetings/:id — elimina (host o admin). */
export const remove: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const existing = await prisma.videoMeeting.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Meeting');
  if (existing.createdBy !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  await prisma.videoMeeting.delete({ where: { id } });
  await logAudit(ctx.user.id, 'meeting.deleted', 'videoMeeting', id);
  return Response.json({ deleted: true });
};

/** POST /meetings/:id/participants — agrega participantes (host o admin). */
export const addParticipant: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const meeting = await prisma.videoMeeting.findUnique({ where: { id } });
  if (!meeting) throw Errors.notFound('Meeting');
  if (meeting.createdBy !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const body = await parseBody(req, meetingParticipantSchema);
  const user = await prisma.user.findUnique({ where: { id: body.userId } });
  if (!user) throw Errors.notFound('User');

  const existing = await prisma.videoMeetingParticipant.findUnique({
    where: { meetingId_userId: { meetingId: id, userId: body.userId } }
  });
  if (existing) {
    throw Errors.validation('User is already a participant.');
  }

  const participant = await prisma.videoMeetingParticipant.create({
    data: { meetingId: id, userId: body.userId, role: body.role }
  });

  await logAudit(ctx.user.id, 'meeting.participant.added', 'videoMeeting', id);
  return Response.json({ participant }, { status: 201 });
};

/**
 * POST /meetings/:id/join — genera un token temporal (5 min)
 * para unirse a la sala Jitsi.
 */
export const join: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const meeting = await prisma.videoMeeting.findUnique({ where: { id } });
  if (!meeting) throw Errors.notFound('Meeting');

  const isParticipant =
    meeting.createdBy === ctx.user.id ||
    (await prisma.videoMeetingParticipant.findUnique({
      where: { meetingId_userId: { meetingId: id, userId: ctx.user.id } }
    })) !== null;
  if (!isParticipant && ctx.user.role !== 'admin') throw Errors.forbidden();

  // El token se sigue emitiendo para auditoría y para instancias self-hosted
  // con JWT; en meet.jit.si se omite de la URL porque no lo reconoce.
  const token = await createJoinToken(meeting.id, ctx.user.id, meeting.jitsiRoom);
  const jitsiUrl = buildJitsiUrl(meeting.jitsiRoom, token);

  // Marca joinedAt si no estaba.
  const part = await prisma.videoMeetingParticipant.findUnique({
    where: { meetingId_userId: { meetingId: id, userId: ctx.user.id } }
  });
  if (part && !part.joinedAt) {
    await prisma.videoMeetingParticipant.update({
      where: { id: part.id },
      data: { joinedAt: new Date() }
    });
  }

  await logAudit(ctx.user.id, 'meeting.joined', 'videoMeeting', id);
  return Response.json({ jitsiUrl, token, expiresInSeconds: 300 });
};

/** POST /meetings/:id/recording — registra la URL de la grabación (host o admin). */
export const setRecording: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const meeting = await prisma.videoMeeting.findUnique({ where: { id } });
  if (!meeting) throw Errors.notFound('Meeting');
  if (meeting.createdBy !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const body = await parseBody(req, recordingSchema);
  const updated = await prisma.videoMeeting.update({
    where: { id },
    data: { recordingUrl: body.recordingUrl }
  });

  await logAudit(ctx.user.id, 'meeting.recording.set', 'videoMeeting', id);
  return Response.json({ meeting: updated });
};

/** POST /meetings/:id/start — cambia estado a `live` (host o admin). */
export const start: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const meeting = await prisma.videoMeeting.findUnique({ where: { id } });
  if (!meeting) throw Errors.notFound('Meeting');
  if (meeting.createdBy !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const updated = await prisma.videoMeeting.update({
    where: { id },
    data: { status: 'live' }
  });

  await logAudit(ctx.user.id, 'meeting.started', 'videoMeeting', id);
  await emitWebhook('meeting.started', {
    meetingId: id,
    title: updated.title,
    jitsiRoom: updated.jitsiRoom
  });

  return Response.json({ meeting: updated });
};

export const meetingHandlers = {
  list: wrap(list, { auth: 'user', rate: 'api' }),
  create: wrap(create, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'meeting.created', entity: 'videoMeeting' }
  }),
  get: wrap(get, { auth: 'user', rate: 'api' }),
  update: wrap(update, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'meeting.updated', entity: 'videoMeeting' }
  }),
  remove: wrap(remove, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'meeting.deleted', entity: 'videoMeeting' }
  }),
  addParticipant: wrap(addParticipant, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'meeting.participant.added', entity: 'videoMeeting' }
  }),
  join: wrap(join, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'meeting.joined', entity: 'videoMeeting' }
  }),
  setRecording: wrap(setRecording, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'meeting.recording.set', entity: 'videoMeeting' }
  }),
  start: wrap(start, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'meeting.started', entity: 'videoMeeting' }
  })
};
