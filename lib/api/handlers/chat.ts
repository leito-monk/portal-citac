import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, paginate, wrap, type Handler } from '../helpers';
import {
  messageCreateSchema,
  messageUpdateSchema,
  reactionSchema,
  readAckSchema,
  channelCreateSchema
} from '@/lib/schemas';
import { logAudit } from '@/lib/audit';
import { canAccessChannel } from '@/lib/chat-access';
import { uploadFile } from '@/lib/storage';
import { slugify } from '@/lib/utils';

const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
]);
const ALLOWED_EXT = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.docx', '.xlsx']);

interface ChannelCtx {
  channel: {
    id: string;
    missionId: string;
    name: string;
    nameZh: string | null;
    type: string;
    companyId: string | null;
    sector: string | null;
    createdAt: Date;
  };
  missionStatus: string | null;
  isChannelOwner: boolean;
  hasInteractionWithCompany: boolean;
}

/**
 * Resuelve el canal y verifica el acceso del usuario.
 * Lanza 404/403 si no puede acceder.
 */
async function getChannelWithAccess(
  channelId: string,
  user: { id: string; role: string }
): Promise<ChannelCtx> {
  const channel = await prisma.chatChannel.findUnique({
    where: { id: channelId },
    select: {
      id: true,
      missionId: true,
      name: true,
      nameZh: true,
      type: true,
      companyId: true,
      sector: true,
      createdAt: true
    }
  });
  if (!channel) throw Errors.notFound('Channel');

  const participation = await prisma.missionParticipant.findUnique({
    where: { missionId_userId: { missionId: channel.missionId, userId: user.id } }
  });
  const missionStatus = participation?.status ?? null;

  let isChannelOwner = false;
  let hasInteractionWithCompany = false;

  if (channel.companyId) {
    if (user.role === 'participante_cn') {
      const company = await prisma.company.findUnique({
        where: { id: channel.companyId },
        select: { createdBy: true }
      });
      isChannelOwner = company?.createdBy === user.id;
    } else if (user.role === 'participante_ar') {
      hasInteractionWithCompany =
        (await prisma.contactInteraction.count({
          where: { userId: user.id, companyId: channel.companyId }
        })) > 0;
    }
  }

  const allowed = canAccessChannel({
    userRole: user.role,
    missionStatus,
    channelType: channel.type,
    isChannelOwner,
    hasInteractionWithCompany
  });
  if (!allowed) throw Errors.forbidden();

  return { channel, missionStatus, isChannelOwner, hasInteractionWithCompany };
}

/** GET /missions/:id/channels — canales accesibles del usuario. */
export const listChannels: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const missionId = (ctx.params.id ?? ctx.params.missionId) as string;

  const mission = await prisma.mission.findUnique({ where: { id: missionId } });
  if (!mission) throw Errors.notFound('Mission');
  if (mission.status !== 'published' && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const participation = await prisma.missionParticipant.findUnique({
    where: { missionId_userId: { missionId, userId: ctx.user.id } }
  });
  const missionStatus = participation?.status ?? null;

  const channels = await prisma.chatChannel.findMany({
    where: { missionId },
    orderBy: { createdAt: 'asc' }
  });

  // Carga previa de datos para evaluar el acceso por canal.
  const companyIds = Array.from(
    new Set(channels.map((ch) => ch.companyId).filter(Boolean) as string[])
  );
  const companies =
    companyIds.length > 0
      ? await prisma.company.findMany({
          where: { id: { in: companyIds } },
          select: { id: true, createdBy: true }
        })
      : [];
  const companyOwner = new Map(companies.map((c) => [c.id, c.createdBy]));

  const interactionCounts =
    ctx.user!.role === 'participante_ar' && companyIds.length > 0
      ? await prisma.contactInteraction.groupBy({
          by: ['companyId'],
          where: { userId: ctx.user!.id, companyId: { in: companyIds } },
          _count: { _all: true }
        })
      : [];
  const interactionSet = new Set(interactionCounts.map((r) => r.companyId));

  const visible = channels.filter((ch) => {
    let isChannelOwner = false;
    let hasInteraction = false;
    if (ch.companyId) {
      if (ctx.user!.role === 'participante_cn') {
        isChannelOwner = companyOwner.get(ch.companyId) === ctx.user!.id;
      } else if (ctx.user!.role === 'participante_ar') {
        hasInteraction = interactionSet.has(ch.companyId);
      }
    }
    return canAccessChannel({
      userRole: ctx.user!.role,
      missionStatus,
      channelType: ch.type,
      isChannelOwner,
      hasInteractionWithCompany: hasInteraction
    });
  });

  return Response.json({ channels: visible });
};

/** POST /channels — crea un canal (admin). */
export const createChannel: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const body = await parseBody(req, channelCreateSchema);

  const missionId = (ctx.params.id ?? ctx.params.missionId) as string;
  if (!missionId) throw Errors.validation('missionId is required.');

  const mission = await prisma.mission.findUnique({ where: { id: missionId } });
  if (!mission) throw Errors.notFound('Mission');

  if (body.type === 'company' && !body.companyId) {
    throw Errors.validation('companyId is required for company channels.');
  }

  const channel = await prisma.chatChannel.create({
    data: {
      missionId,
      name: body.name,
      nameZh: body.nameZh ?? null,
      type: body.type,
      companyId: body.companyId ?? null,
      sector: body.sector ?? null,
      createdBy: ctx.user.id
    }
  });

  await logAudit(ctx.user.id, 'channel.created', 'chatChannel', channel.id);
  return Response.json({ channel }, { status: 201 });
};

/** GET /channels/:id/messages — mensajes (cursor pagination, más recientes al final). */
export const listMessages: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const { channel } = await getChannelWithAccess(
    ctx.params.id as string,
    ctx.user
  );

  const result = await paginate(req, {
    where: { channelId: channel.id, deleted: false },
    findMany: (args) =>
      prisma.chatMessage.findMany({
        ...args,
        include: {
          user: { select: { id: true, name: true, email: true, avatarUrl: true } }
        }
      }),
    count: (w) => prisma.chatMessage.count({ where: w })
  });

  // Los mensajes se devuelven en orden cronológico (ascendente).
  const data = [...result.data].reverse();
  return Response.json({ ...result, data });
};

/** POST /channels/:id/messages — envía un mensaje. */
export const sendMessage: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const { channel } = await getChannelWithAccess(
    ctx.params.id as string,
    ctx.user
  );

  const body = await parseBody(req, messageCreateSchema);

  if (body.replyTo) {
    const parent = await prisma.chatMessage.findUnique({
      where: { id: body.replyTo },
      select: { channelId: true }
    });
    if (!parent || parent.channelId !== channel.id) {
      throw Errors.validation('replyTo must reference a message in this channel.');
    }
  }

  const message = await prisma.chatMessage.create({
    data: {
      channelId: channel.id,
      userId: ctx.user.id,
      body: body.body,
      replyTo: body.replyTo ?? null,
      attachments: body.attachments ?? undefined
    }
  });

  await logAudit(ctx.user.id, 'message.sent', 'chatMessage', message.id);
  return Response.json({ message }, { status: 201 });
};

/** PATCH /messages/:id — edita un mensaje (autor). */
export const editMessage: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const existing = await prisma.chatMessage.findUnique({ where: { id } });
  if (!existing || existing.deleted) throw Errors.notFound('Message');
  if (existing.userId !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  await getChannelWithAccess(existing.channelId, ctx.user);

  const body = await parseBody(req, messageUpdateSchema);
  const message = await prisma.chatMessage.update({
    where: { id },
    data: { body: body.body, editedAt: new Date() }
  });

  await logAudit(ctx.user.id, 'message.edited', 'chatMessage', id);
  return Response.json({ message });
};

/** DELETE /messages/:id — elimina (autor o admin). */
export const deleteMessage: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const existing = await prisma.chatMessage.findUnique({ where: { id } });
  if (!existing || existing.deleted) throw Errors.notFound('Message');
  if (existing.userId !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  await getChannelWithAccess(existing.channelId, ctx.user);

  await prisma.chatMessage.update({
    where: { id },
    data: { deleted: true, body: '' }
  });

  await logAudit(ctx.user.id, 'message.deleted', 'chatMessage', id);
  return Response.json({ deleted: true });
};

/** POST /messages/:id/reactions — agrega o quita una reacción. */
export const reactMessage: Handler = async (req, ctx) => {
  const user = ctx.user;
  if (!user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const existing = await prisma.chatMessage.findUnique({ where: { id } });
  if (!existing || existing.deleted) throw Errors.notFound('Message');

  await getChannelWithAccess(existing.channelId, user);

  const body = await parseBody(req, reactionSchema);
  const reactions = (existing.reactions as Record<string, string[]>) || {};
  const users = reactions[body.emoji] || [];

  if (body.action === 'add') {
    if (!users.includes(user.id)) {
      reactions[body.emoji] = [...users, user.id];
    }
  } else {
    reactions[body.emoji] = users.filter((u) => u !== user.id);
    if (reactions[body.emoji].length === 0) delete reactions[body.emoji];
  }

  const message = await prisma.chatMessage.update({
    where: { id },
    data: { reactions }
  });

  return Response.json({ message });
};

/** POST /channels/:id/read — marca como leído hasta el messageId indicado. */
export const markRead: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const { channel } = await getChannelWithAccess(
    ctx.params.id as string,
    ctx.user
  );

  const body = await parseBody(req, readAckSchema);

  const member = await prisma.chatChannelMember.upsert({
    where: {
      channelId_userId: { channelId: channel.id, userId: ctx.user.id }
    },
    create: {
      channelId: channel.id,
      userId: ctx.user.id,
      lastReadMessageId: body.messageId
    },
    update: { lastReadMessageId: body.messageId }
  });

  return Response.json({ member });
};

/**
 * POST /channels/:id/attachments — sube un archivo (multipart/form-data).
 * Máx 25 MB; tipos: pdf, png, jpg, docx, xlsx.
 */
export const uploadAttachment: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const { channel } = await getChannelWithAccess(
    ctx.params.id as string,
    ctx.user
  );

  const contentType = req.headers.get('content-type') || '';
  if (!contentType.includes('multipart/form-data')) {
    throw Errors.validation('Content-Type must be multipart/form-data.');
  }

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    throw Errors.validation('Missing file field.');
  }

  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw Errors.validation('File exceeds 25 MB limit.');
  }

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!ALLOWED_EXT.has('.' + ext) && !ALLOWED_TYPES.has(file.type)) {
    throw Errors.validation(
      'File type not allowed. Use pdf, png, jpg, docx or xlsx.'
    );
  }

  const key = `chat/${channel.id}/${Date.now()}-${slugify(file.name) || 'file'}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  const url = await uploadFile(key, buffer, file.type);

  return Response.json({ url, name: file.name, size: file.size }, { status: 201 });
};

export const chatHandlers = {
  listChannels: wrap(listChannels, { auth: 'user', rate: 'api' }),
  createChannel: wrap(createChannel, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'channel.created', entity: 'chatChannel' }
  }),
  listMessages: wrap(listMessages, { auth: 'user', rate: 'api' }),
  sendMessage: wrap(sendMessage, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'message.sent', entity: 'chatMessage' }
  }),
  editMessage: wrap(editMessage, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'message.edited', entity: 'chatMessage' }
  }),
  deleteMessage: wrap(deleteMessage, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'message.deleted', entity: 'chatMessage' }
  }),
  reactMessage: wrap(reactMessage, { auth: 'user', rate: 'api' }),
  markRead: wrap(markRead, { auth: 'user', rate: 'api' }),
  uploadAttachment: wrap(uploadAttachment, { auth: 'user', rate: 'api' })
};
