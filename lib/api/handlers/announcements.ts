import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, paginate, wrap, type Handler } from '../helpers';
import { announcementCreateSchema, announcementUpdateSchema } from '@/lib/schemas';
import { logAudit } from '@/lib/audit';

/** GET /announcements — anuncios (admin ve todos; usuarios los publicados). */
export const list: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const result = await paginate(req, {
    where: {},
    findMany: (args) =>
      prisma.announcement.findMany({
        ...args,
        include: {
          mission: { select: { id: true, name: true, nameZh: true } }
        }
      }),
    count: (w) => prisma.announcement.count({ where: w })
  });
  return Response.json(result);
};

/** POST /announcements — crea un anuncio (admin). */
export const create: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const body = await parseBody(req, announcementCreateSchema);

  if (body.missionId) {
    const mission = await prisma.mission.findUnique({ where: { id: body.missionId } });
    if (!mission) throw Errors.notFound('Mission');
  }

  const announcement = await prisma.announcement.create({
    data: {
      title: body.title,
      titleZh: body.titleZh ?? null,
      content: body.content,
      contentZh: body.contentZh ?? null,
      missionId: body.missionId ?? null,
      createdBy: ctx.user.id
    }
  });

  await logAudit(ctx.user.id, 'announcement.created', 'announcement', announcement.id);
  return Response.json({ announcement }, { status: 201 });
};

/** GET /announcements/:id — detalle. */
export const get: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const announcement = await prisma.announcement.findUnique({
    where: { id },
    include: { mission: { select: { id: true, name: true, nameZh: true } } }
  });
  if (!announcement) throw Errors.notFound('Announcement');
  return Response.json({ announcement });
};

/** PATCH /announcements/:id — actualiza (admin). */
export const update: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const id = ctx.params.id as string;
  const body = await parseBody(req, announcementUpdateSchema);

  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Announcement');

  const data: Record<string, unknown> = {};
  if (body.title !== undefined) data.title = body.title;
  if (body.titleZh !== undefined) data.titleZh = body.titleZh;
  if (body.content !== undefined) data.content = body.content;
  if (body.contentZh !== undefined) data.contentZh = body.contentZh;
  if (body.missionId !== undefined) {
    if (body.missionId) {
      const mission = await prisma.mission.findUnique({ where: { id: body.missionId } });
      if (!mission) throw Errors.notFound('Mission');
    }
    data.missionId = body.missionId || null;
  }

  const announcement = await prisma.announcement.update({ where: { id }, data });
  await logAudit(ctx.user.id, 'announcement.updated', 'announcement', id);
  return Response.json({ announcement });
};

/** DELETE /announcements/:id — elimina (admin). */
export const remove: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const id = ctx.params.id as string;
  const existing = await prisma.announcement.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Announcement');

  await prisma.announcement.delete({ where: { id } });
  await logAudit(ctx.user.id, 'announcement.deleted', 'announcement', id);
  return Response.json({ deleted: true });
};

export const announcementHandlers = {
  list: wrap(list, { auth: 'user', rate: 'api' }),
  create: wrap(create, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'announcement.created', entity: 'announcement' }
  }),
  get: wrap(get, { auth: 'user', rate: 'api' }),
  update: wrap(update, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'announcement.updated', entity: 'announcement' }
  }),
  remove: wrap(remove, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'announcement.deleted', entity: 'announcement' }
  })
};
