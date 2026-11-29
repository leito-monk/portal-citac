import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, paginate, wrap, type Handler } from '../helpers';
import {
  inviteParticipantSchema,
  missionCreateSchema,
  missionUpdateSchema
} from '@/lib/schemas';
import { logAudit } from '@/lib/audit';
import { emitWebhook } from '@/lib/webhooks';

function missionWhereFor(user: { role: string }): Record<string, unknown> {
  if (user.role === 'admin') return {};
  return { status: 'published' };
}

/** GET /missions — lista (publicadas; admin ve también drafts). */
export const list: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const result = await paginate(req, {
    where: missionWhereFor(ctx.user),
    findMany: (args) => prisma.mission.findMany(args),
    count: (where) => prisma.mission.count({ where })
  });
  return Response.json(result);
};

/** POST /missions — crea una misión (admin). */
export const create: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const body = await parseBody(req, missionCreateSchema);

  const mission = await prisma.mission.create({
    data: {
      name: body.name,
      nameZh: body.nameZh ?? null,
      description: body.description ?? null,
      descriptionZh: body.descriptionZh ?? null,
      startDate: new Date(body.startDate + 'T00:00:00Z'),
      endDate: new Date(body.endDate + 'T00:00:00Z'),
      cities: body.cities,
      createdBy: ctx.user.id
    }
  });

  await logAudit(ctx.user.id, 'mission.created', 'mission', mission.id);
  return Response.json({ mission }, { status: 201 });
};

/** GET /missions/:id — detalle con participantes y empresas. */
export const get: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const mission = await prisma.mission.findUnique({
    where: { id },
    include: {
      participants: {
        include: { user: { select: { id: true, email: true, name: true, role: true, orgName: true, avatarUrl: true } } },
        orderBy: { invitedAt: 'asc' }
      },
      companies: {
        include: { company: { select: { id: true, name: true, nameZh: true, sector: true, logoUrl: true } } }
      }
    }
  });
  if (!mission) throw Errors.notFound('Mission');
  if (mission.status !== 'published' && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const myParticipation = mission.participants.find((p) => p.userId === ctx.user!.id);
  return Response.json({
    mission: {
      ...mission,
      myParticipation: myParticipation
        ? { status: myParticipation.status, confirmedAt: myParticipation.confirmedAt }
        : null
    }
  });
};

/** PATCH /missions/:id — actualiza (admin). */
export const update: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const id = ctx.params.id as string;
  const body = await parseBody(req, missionUpdateSchema);

  const existing = await prisma.mission.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Mission');

  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = body.name;
  if (body.nameZh !== undefined) data.nameZh = body.nameZh;
  if (body.description !== undefined) data.description = body.description;
  if (body.descriptionZh !== undefined) data.descriptionZh = body.descriptionZh;
  if (body.startDate !== undefined) data.startDate = new Date(body.startDate + 'T00:00:00Z');
  if (body.endDate !== undefined) data.endDate = new Date(body.endDate + 'T00:00:00Z');
  if (body.cities !== undefined) data.cities = body.cities;

  const mission = await prisma.mission.update({ where: { id }, data });
  await logAudit(ctx.user.id, 'mission.updated', 'mission', id);
  return Response.json({ mission });
};

/**
 * POST /missions/:id/publish — publica la misión (admin).
 * Crea el canal `general` automáticamente y emite el webhook
 * `mission.published`.
 */
export const publish: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const id = ctx.params.id as string;

  const mission = await prisma.mission.findUnique({ where: { id } });
  if (!mission) throw Errors.notFound('Mission');
  if (mission.status === 'published') {
    throw Errors.validation('Mission is already published.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const m = await tx.mission.update({
      where: { id },
      data: { status: 'published' }
    });

    // Canal general (idempotente: si ya existe no se duplica).
    const existingChannel = await tx.chatChannel.findFirst({
      where: { missionId: id, type: 'general' }
    });
    if (!existingChannel) {
      await tx.chatChannel.create({
        data: {
          missionId: id,
          name: 'general',
          nameZh: '通用',
          type: 'general',
          createdBy: ctx.user!.id
        }
      });
    }

    return m;
  });

  await logAudit(ctx.user.id, 'mission.published', 'mission', id);
  await emitWebhook('mission.published', {
    missionId: id,
    name: updated.name,
    startDate: updated.startDate.toISOString(),
    endDate: updated.endDate.toISOString(),
    cities: updated.cities
  });

  return Response.json({ mission: updated });
};

/**
 * POST /missions/:id/invite — invita a un participante por email (admin).
 * Si el usuario no existe todavía se crea con rol `viewer`
 * (lo completará en onboarding tras su primer login).
 */
export const invite: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const id = ctx.params.id as string;
  const body = await parseBody(req, inviteParticipantSchema);
  const email = body.email.toLowerCase();

  const mission = await prisma.mission.findUnique({ where: { id } });
  if (!mission) throw Errors.notFound('Mission');

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.user.create({
      data: { email, name: email.split('@')[0], role: 'viewer' }
    });
  }

  const existing = await prisma.missionParticipant.findUnique({
    where: { missionId_userId: { missionId: id, userId: user.id } }
  });
  if (existing) {
    throw Errors.validation('User is already invited to this mission.');
  }

  const participation = await prisma.missionParticipant.create({
    data: { missionId: id, userId: user.id, status: 'pending' }
  });

  await logAudit(ctx.user.id, 'participant.invited', 'mission', id, {
    invitedEmail: email
  });

  return Response.json({ participation, user: { id: user.id, email: user.email } }, { status: 201 });
};

/**
 * POST /missions/:id/confirm — el invitado confirma su participación.
 * Emite el webhook `participant.confirmed`.
 */
export const confirm: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;

  const participation = await prisma.missionParticipant.findUnique({
    where: { missionId_userId: { missionId: id, userId: ctx.user.id } }
  });
  if (!participation) {
    throw Errors.notFound('Participation');
  }
  if (participation.status === 'confirmed') {
    return Response.json({ participation });
  }

  const updated = await prisma.missionParticipant.update({
    where: { id: participation.id },
    data: { status: 'confirmed', confirmedAt: new Date() }
  });

  await logAudit(ctx.user.id, 'participant.confirmed', 'mission', id);
  await emitWebhook('participant.confirmed', {
    missionId: id,
    userId: ctx.user.id,
    email: ctx.user.email
  });

  return Response.json({ participation: updated });
};

/** GET /missions/:id/participants — lista de participantes. */
export const listParticipants: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const mission = await prisma.mission.findUnique({ where: { id } });
  if (!mission) throw Errors.notFound('Mission');
  if (mission.status !== 'published' && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const participants = await prisma.missionParticipant.findMany({
    where: { missionId: id },
    include: {
      user: { select: { id: true, email: true, name: true, role: true, orgName: true, avatarUrl: true } }
    },
    orderBy: { invitedAt: 'asc' }
  });

  return Response.json({ participants });
};

/** GET /missions/:id/companies — empresas de la misión. */
export const listCompanies: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const mission = await prisma.mission.findUnique({ where: { id } });
  if (!mission) throw Errors.notFound('Mission');
  if (mission.status !== 'published' && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const companies = await prisma.missionCompany.findMany({
    where: { missionId: id },
    include: {
      company: {
        select: {
          id: true,
          name: true,
          nameZh: true,
          sector: true,
          description: true,
          descriptionZh: true,
          website: true,
          contactEmail: true,
          contactPhone: true,
          logoUrl: true
        }
      }
    },
    orderBy: { id: 'asc' }
  });

  return Response.json({ companies });
};

export const missionHandlers = {
  list: wrap(list, { auth: 'user', rate: 'api' }),
  create: wrap(create, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'mission.created', entity: 'mission' }
  }),
  get: wrap(get, { auth: 'user', rate: 'api' }),
  update: wrap(update, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'mission.updated', entity: 'mission' }
  }),
  publish: wrap(publish, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'mission.published', entity: 'mission' }
  }),
  invite: wrap(invite, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'participant.invited', entity: 'mission' }
  }),
  confirm: wrap(confirm, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'participant.confirmed', entity: 'mission' }
  }),
  listParticipants: wrap(listParticipants, { auth: 'user', rate: 'api' }),
  listCompanies: wrap(listCompanies, { auth: 'user', rate: 'api' })
};
