import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, paginate, wrap, type Handler } from '../helpers';
import { userUpdateSchema } from '@/lib/schemas';
import { logAudit } from '@/lib/audit';

/** GET /admin/metrics — métricas agregadas del portal. */
export const metrics: Handler = async (_req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();

  const [
    users,
    missions,
    publishedMissions,
    participants,
    confirmedParticipants,
    companies,
    products,
    interactions,
    meetings,
    completedMeetings,
    channels,
    messages,
    directives,
    publishedDirectives,
    announcements
  ] = await Promise.all([
    prisma.user.count(),
    prisma.mission.count(),
    prisma.mission.count({ where: { status: 'published' } }),
    prisma.missionParticipant.count(),
    prisma.missionParticipant.count({ where: { status: 'confirmed' } }),
    prisma.company.count(),
    prisma.product.count(),
    prisma.contactInteraction.count(),
    prisma.videoMeeting.count(),
    prisma.videoMeeting.count({ where: { status: 'completed' } }),
    prisma.chatChannel.count(),
    prisma.chatMessage.count({ where: { deleted: false } }),
    prisma.directive.count(),
    prisma.directive.count({ where: { published: true } }),
    prisma.announcement.count()
  ]);

  return Response.json({
    metrics: {
      users,
      missions,
      publishedMissions,
      participants,
      confirmedParticipants,
      companies,
      products,
      interactions,
      meetings,
      completedMeetings,
      channels,
      messages,
      directives,
      publishedDirectives,
      announcements
    }
  });
};

/** GET /admin/users — lista de usuarios (cursor pagination). */
export const listUsers: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();

  const result = await paginate(req, {
    where: {},
    findMany: (args) =>
      prisma.user.findMany({
        ...args,
        select: {
          id: true,
          email: true,
          name: true,
          avatarUrl: true,
          role: true,
          orgName: true,
          orgType: true,
          country: true,
          createdAt: true
        }
      }),
    count: (w) => prisma.user.count({ where: w })
  });
  return Response.json(result);
};

/** PATCH /admin/users/:id — actualiza rol/datos de un usuario. */
export const updateUser: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();

  const id = ctx.params.id as string;
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('User');

  const body = await parseBody(req, userUpdateSchema);
  const data: Record<string, unknown> = {};
  if (body.role !== undefined) data.role = body.role;
  if (body.orgName !== undefined) data.orgName = body.orgName;
  if (body.orgType !== undefined) data.orgType = body.orgType;
  if (body.country !== undefined) data.country = body.country;

  const user = await prisma.user.update({ where: { id }, data });
  await logAudit(ctx.user.id, 'admin.user.updated', 'user', id);
  return Response.json({ user });
};

/** DELETE /admin/users/:id — elimina un usuario (no el admin actual). */
export const removeUser: Handler = async (_req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();

  const id = ctx.params.id as string;
  if (id === ctx.user.id) {
    throw Errors.validation('You cannot delete your own account.');
  }

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('User');

  await prisma.user.delete({ where: { id } });
  await logAudit(ctx.user.id, 'admin.user.deleted', 'user', id);
  return Response.json({ deleted: true });
};

export const adminHandlers = {
  metrics: wrap(metrics, { auth: 'admin', rate: 'api' }),
  listUsers: wrap(listUsers, { auth: 'admin', rate: 'api' }),
  updateUser: wrap(updateUser, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'admin.user.updated', entity: 'user' }
  }),
  removeUser: wrap(removeUser, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'admin.user.deleted', entity: 'user' }
  })
};
