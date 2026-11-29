import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, paginate, wrap, type Handler } from '../helpers';
import {
  interactionCreateSchema,
  interactionUpdateSchema
} from '@/lib/schemas';
import { logAudit } from '@/lib/audit';
import { emitWebhook } from '@/lib/webhooks';

/** GET /contacts — interacciones del usuario (o todas para admin). */
export const list: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const where =
    ctx.user.role === 'admin' ? {} : { userId: ctx.user.id };

  const result = await paginate(req, {
    where,
    findMany: (args) =>
      prisma.contactInteraction.findMany({
        ...args,
        include: {
          company: { select: { id: true, name: true, nameZh: true, logoUrl: true } },
          mission: { select: { id: true, name: true, nameZh: true } }
        }
      }),
    count: (w) => prisma.contactInteraction.count({ where: w })
  });
  return Response.json(result);
};

/**
 * POST /contacts — registra una interacción.
 * Flujo B2B simple: solo 3 campos obligatorios (companyId, type, summary).
 */
export const create: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const body = await parseBody(req, interactionCreateSchema);

  const company = await prisma.company.findUnique({ where: { id: body.companyId } });
  if (!company) throw Errors.notFound('Company');

  if (body.missionId) {
    const mission = await prisma.mission.findUnique({ where: { id: body.missionId } });
    if (!mission) throw Errors.notFound('Mission');
  }

  const interaction = await prisma.contactInteraction.create({
    data: {
      userId: ctx.user.id,
      companyId: body.companyId,
      missionId: body.missionId ?? null,
      date: new Date((body.date || new Date().toISOString().slice(0, 10)) + 'T00:00:00Z'),
      type: body.type,
      summary: body.summary,
      summaryZh: body.summaryZh ?? null,
      followUpNeeded: body.followUpNeeded ?? false,
      followUpDate: body.followUpDate
        ? new Date(body.followUpDate + 'T00:00:00Z')
        : null,
      notes: body.notes ?? null
    }
  });

  await logAudit(ctx.user.id, 'interaction.created', 'contactInteraction', interaction.id);
  await emitWebhook('interaction.created', {
    interactionId: interaction.id,
    userId: ctx.user.id,
    companyId: body.companyId,
    type: body.type
  });

  return Response.json({ interaction }, { status: 201 });
};

/** GET /contacts/:id — detalle. */
export const get: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const interaction = await prisma.contactInteraction.findUnique({
    where: { id },
    include: {
      company: {
        select: {
          id: true, name: true, nameZh: true, sector: true,
          website: true, contactEmail: true, contactPhone: true, logoUrl: true
        }
      },
      mission: { select: { id: true, name: true, nameZh: true } }
    }
  });
  if (!interaction) throw Errors.notFound('Interaction');
  if (interaction.userId !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }
  return Response.json({ interaction });
};

/** PATCH /contacts/:id — actualiza (autor o admin). */
export const update: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const existing = await prisma.contactInteraction.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Interaction');
  if (existing.userId !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  const body = await parseBody(req, interactionUpdateSchema);
  const data: Record<string, unknown> = {};
  if (body.companyId !== undefined) data.companyId = body.companyId;
  if (body.type !== undefined) data.type = body.type;
  if (body.summary !== undefined) data.summary = body.summary;
  if (body.summaryZh !== undefined) data.summaryZh = body.summaryZh;
  if (body.date !== undefined) data.date = new Date(body.date + 'T00:00:00Z');
  if (body.followUpNeeded !== undefined) data.followUpNeeded = body.followUpNeeded;
  if (body.followUpDate !== undefined) {
    data.followUpDate = body.followUpDate ? new Date(body.followUpDate + 'T00:00:00Z') : null;
  }
  if (body.notes !== undefined) data.notes = body.notes;
  if (body.missionId !== undefined) data.missionId = body.missionId;

  const interaction = await prisma.contactInteraction.update({ where: { id }, data });
  await logAudit(ctx.user.id, 'interaction.updated', 'contactInteraction', id);
  return Response.json({ interaction });
};

/** DELETE /contacts/:id — elimina (autor o admin). */
export const remove: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const existing = await prisma.contactInteraction.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Interaction');
  if (existing.userId !== ctx.user.id && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }

  await prisma.contactInteraction.delete({ where: { id } });
  await logAudit(ctx.user.id, 'interaction.deleted', 'contactInteraction', id);
  return Response.json({ deleted: true });
};

export const contactHandlers = {
  list: wrap(list, { auth: 'user', rate: 'api' }),
  create: wrap(create, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'interaction.created', entity: 'contactInteraction' }
  }),
  get: wrap(get, { auth: 'user', rate: 'api' }),
  update: wrap(update, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'interaction.updated', entity: 'contactInteraction' }
  }),
  remove: wrap(remove, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'interaction.deleted', entity: 'contactInteraction' }
  })
};
