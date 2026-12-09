import { Server as SocketIOServer } from 'socket.io';
import { createServer, type Server as HttpServer } from 'http';
import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/jwt';
import { canAccessChannel } from '@/lib/chat-access';

/**
 * Servidor Socket.io en el mismo proceso Node de Next.js (instrumentation.ts).
 *
 * Eventos (spec 13.5):
 *  cliente → servidor: message:send, message:edit, message:delete,
 *                      typing:start, typing:stop, read:ack,
 *                      reaction:add, reaction:remove,
 *                      channel:join (gestión de rooms: el cliente se une al
 *                      room del canal al abrirlo, para recibir eventos)
 *  servidor → cliente: message:new, message:edited, message:deleted,
 *                      typing, read:update, reaction:update
 *
 * Auth: el handshake lleva `auth.token` = access JWT (HS256, type=access).
 * Rooms: `channel:<id>` — el socket se une al room cuando el cliente emite
 * su primer evento sobre ese canal (tras validar acceso).
 */

interface SocketUser {
  id: string;
  name: string;
  email: string | null;
  role: string;
}

let server: SocketIOServer | null = null;
let httpServer: HttpServer | null = null;

const REACTION_EMOJIS = new Set(['👍', '✅', '🇦🇷', '🇨🇳']);

async function resolveChannelAccess(
  channelId: string,
  user: SocketUser
): Promise<{
  channel: { id: string; missionId: string; type: string; companyId: string | null };
} | null> {
  const channel = await prisma.chatChannel.findUnique({
    where: { id: channelId },
    select: { id: true, missionId: true, type: true, companyId: true }
  });
  if (!channel) return null;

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
  if (!allowed) return null;
  return { channel };
}

function roomName(channelId: string): string {
  return `channel:${channelId}`;
}

export function startSocketServer(): void {
  if (server) return;

  const port = parseInt(process.env.SOCKET_PORT || '3001', 10);
  const origins = (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((s) => s.trim());

  httpServer = createServer();
  server = new SocketIOServer(httpServer, {
    cors: { origin: origins, methods: ['GET', 'POST'] }
  });

  // ── Auth middleware ────────────────────────────────────────────────
  server.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token as string | undefined;
      if (!token) return next(new Error('unauthorized'));
      const payload = await verifyToken(token);
      if (!payload || payload.type !== 'access' || !payload.sub) {
        return next(new Error('unauthorized'));
      }
      const user = await prisma.user.findUnique({
        where: { id: String(payload.sub) },
        select: { id: true, name: true, email: true, role: true }
      });
      if (!user) return next(new Error('unauthorized'));
      (socket.data as { user?: SocketUser }).user = user;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  server.on('connection', (socket) => {
    const user = (socket.data as { user?: SocketUser }).user;
    if (!user) return;

    const joinRoom = (channelId: string) => {
      if (!socket.rooms.has(roomName(channelId))) {
        void socket.join(roomName(channelId));
      }
    };

    // ── channel:join ─────────────────────────────────────────────────
    // El cliente se une al room del canal al abrirlo (tras validar acceso),
    // para poder recibir los eventos del canal.
    socket.on('channel:join', async (data: unknown, ack?: (r: unknown) => void) => {
      try {
        const { channelId } = (data || {}) as { channelId?: string };
        if (!channelId) {
          ack?.({ ok: false, error: 'channelId is required' });
          return;
        }
        const access = await resolveChannelAccess(channelId, user);
        if (!access) {
          ack?.({ ok: false, error: 'forbidden' });
          return;
        }
        joinRoom(channelId);
        ack?.({ ok: true });
      } catch (err) {
        console.error('[socket] channel:join', err);
        ack?.({ ok: false, error: 'internal error' });
      }
    });

    // ── message:send ─────────────────────────────────────────────────
    socket.on('message:send', async (data: unknown, ack?: (r: unknown) => void) => {
      try {
        const { channelId, body, replyTo, attachments } = (data || {}) as {
          channelId?: string;
          body?: string;
          replyTo?: string;
          attachments?: unknown;
        };
        if (!channelId || typeof body !== 'string' || !body.trim()) {
          ack?.({ ok: false, error: 'channelId and body are required' });
          return;
        }
        const access = await resolveChannelAccess(channelId, user);
        if (!access) {
          ack?.({ ok: false, error: 'forbidden' });
          return;
        }
        if (replyTo) {
          const parent = await prisma.chatMessage.findUnique({
            where: { id: replyTo },
            select: { channelId: true }
          });
          if (!parent || parent.channelId !== channelId) {
            ack?.({ ok: false, error: 'invalid replyTo' });
            return;
          }
        }
        const message = await prisma.chatMessage.create({
          data: {
            channelId,
            userId: user.id,
            body: body.trim(),
            replyTo: replyTo ?? null,
            attachments: (attachments as unknown) ?? undefined
          }
        });
        joinRoom(channelId);
        socket.to(roomName(channelId)).emit('message:new', {
          id: message.id,
          channelId,
          userId: user.id,
          userName: user.name,
          body: message.body,
          replyTo: message.replyTo,
          attachments: message.attachments,
          createdAt: message.createdAt
        });
        ack?.({ ok: true, message });
      } catch (err) {
        console.error('[socket] message:send', err);
        ack?.({ ok: false, error: 'internal error' });
      }
    });

    // ── message:edit ─────────────────────────────────────────────────
    socket.on('message:edit', async (data: unknown, ack?: (r: unknown) => void) => {
      try {
        const { messageId, body } = (data || {}) as { messageId?: string; body?: string };
        if (!messageId || typeof body !== 'string' || !body.trim()) {
          ack?.({ ok: false, error: 'messageId and body are required' });
          return;
        }
        const existing = await prisma.chatMessage.findUnique({ where: { id: messageId } });
        if (!existing || existing.deleted) {
          ack?.({ ok: false, error: 'not found' });
          return;
        }
        if (existing.userId !== user.id && user.role !== 'admin') {
          ack?.({ ok: false, error: 'forbidden' });
          return;
        }
        const access = await resolveChannelAccess(existing.channelId, user);
        if (!access) {
          ack?.({ ok: false, error: 'forbidden' });
          return;
        }
        const message = await prisma.chatMessage.update({
          where: { id: messageId },
          data: { body: body.trim(), editedAt: new Date() }
        });
        joinRoom(existing.channelId);
        socket.to(roomName(existing.channelId)).emit('message:edited', {
          id: message.id,
          channelId: existing.channelId,
          body: message.body,
          editedAt: message.editedAt
        });
        ack?.({ ok: true, message });
      } catch (err) {
        console.error('[socket] message:edit', err);
        ack?.({ ok: false, error: 'internal error' });
      }
    });

    // ── message:delete ───────────────────────────────────────────────
    socket.on('message:delete', async (data: unknown, ack?: (r: unknown) => void) => {
      try {
        const { messageId } = (data || {}) as { messageId?: string };
        if (!messageId) {
          ack?.({ ok: false, error: 'messageId is required' });
          return;
        }
        const existing = await prisma.chatMessage.findUnique({ where: { id: messageId } });
        if (!existing || existing.deleted) {
          ack?.({ ok: false, error: 'not found' });
          return;
        }
        if (existing.userId !== user.id && user.role !== 'admin') {
          ack?.({ ok: false, error: 'forbidden' });
          return;
        }
        const access = await resolveChannelAccess(existing.channelId, user);
        if (!access) {
          ack?.({ ok: false, error: 'forbidden' });
          return;
        }
        await prisma.chatMessage.update({
          where: { id: messageId },
          data: { deleted: true, body: '' }
        });
        joinRoom(existing.channelId);
        socket.to(roomName(existing.channelId)).emit('message:deleted', {
          id: messageId,
          channelId: existing.channelId
        });
        ack?.({ ok: true });
      } catch (err) {
        console.error('[socket] message:delete', err);
        ack?.({ ok: false, error: 'internal error' });
      }
    });

    // ── typing:start / typing:stop ───────────────────────────────────
    const typingHandler =
      (event: 'typing:start' | 'typing:stop') =>
      async (data: unknown) => {
        try {
          const { channelId } = (data || {}) as { channelId?: string };
          if (!channelId) return;
          const access = await resolveChannelAccess(channelId, user);
          if (!access) return;
          joinRoom(channelId);
          socket.to(roomName(channelId)).emit('typing', {
            channelId,
            userId: user.id,
            userName: user.name,
            typing: event === 'typing:start'
          });
        } catch (err) {
          console.error(`[socket] ${event}`, err);
        }
      };
    socket.on('typing:start', typingHandler('typing:start'));
    socket.on('typing:stop', typingHandler('typing:stop'));

    // ── read:ack ─────────────────────────────────────────────────────
    socket.on('read:ack', async (data: unknown, ack?: (r: unknown) => void) => {
      try {
        const { channelId, messageId } = (data || {}) as {
          channelId?: string;
          messageId?: string;
        };
        if (!channelId || !messageId) {
          ack?.({ ok: false, error: 'channelId and messageId are required' });
          return;
        }
        const access = await resolveChannelAccess(channelId, user);
        if (!access) {
          ack?.({ ok: false, error: 'forbidden' });
          return;
        }
        await prisma.chatChannelMember.upsert({
          where: { channelId_userId: { channelId, userId: user.id } },
          create: { channelId, userId: user.id, lastReadMessageId: messageId },
          update: { lastReadMessageId: messageId }
        });
        joinRoom(channelId);
        socket.to(roomName(channelId)).emit('read:update', {
          channelId,
          userId: user.id,
          lastReadMessageId: messageId
        });
        ack?.({ ok: true });
      } catch (err) {
        console.error('[socket] read:ack', err);
        ack?.({ ok: false, error: 'internal error' });
      }
    });

    // ── reaction:add / reaction:remove ───────────────────────────────
    const reactionHandler =
      (event: 'reaction:add' | 'reaction:remove') =>
      async (data: unknown, ack?: (r: unknown) => void) => {
        try {
          const { messageId, emoji } = (data || {}) as {
            messageId?: string;
            emoji?: string;
          };
          if (!messageId || !emoji) {
            ack?.({ ok: false, error: 'messageId and emoji are required' });
            return;
          }
          if (!REACTION_EMOJIS.has(emoji)) {
            ack?.({ ok: false, error: 'emoji not allowed' });
            return;
          }
          const existing = await prisma.chatMessage.findUnique({ where: { id: messageId } });
          if (!existing || existing.deleted) {
            ack?.({ ok: false, error: 'not found' });
            return;
          }
          const access = await resolveChannelAccess(existing.channelId, user);
          if (!access) {
            ack?.({ ok: false, error: 'forbidden' });
            return;
          }
          const reactions = (existing.reactions as Record<string, string[]>) || {};
          const users = reactions[emoji] || [];
          if (event === 'reaction:add') {
            if (!users.includes(user.id)) reactions[emoji] = [...users, user.id];
          } else {
            reactions[emoji] = users.filter((u) => u !== user.id);
            if (reactions[emoji].length === 0) delete reactions[emoji];
          }
          const message = await prisma.chatMessage.update({
            where: { id: messageId },
            data: { reactions }
          });
          joinRoom(existing.channelId);
          socket.to(roomName(existing.channelId)).emit('reaction:update', {
            id: message.id,
            channelId: existing.channelId,
            reactions: message.reactions
          });
          ack?.({ ok: true, message });
        } catch (err) {
          console.error(`[socket] ${event}`, err);
          ack?.({ ok: false, error: 'internal error' });
        }
      };
    socket.on('reaction:add', reactionHandler('reaction:add'));
    socket.on('reaction:remove', reactionHandler('reaction:remove'));
  });

  httpServer.listen(port, () => {
    console.log(`[socket] listening on :${port}`);
  });
}

export function stopSocketServer(): void {
  server?.close();
  httpServer?.close();
  server = null;
  httpServer = null;
}
