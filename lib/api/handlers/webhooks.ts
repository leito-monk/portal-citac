import { randomBytes } from 'crypto';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, paginate, wrap, type Handler } from '../helpers';
import { webhookCreateSchema } from '@/lib/schemas';
import { logAudit } from '@/lib/audit';

/** GET /webhooks — lista de webhooks (admin). */
export const list: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();

  const result = await paginate(req, {
    where: {},
    findMany: (args) =>
      prisma.webhook.findMany({
        ...args,
        select: {
          id: true,
          url: true,
          events: true,
          active: true,
          createdAt: true,
          updatedAt: true
        }
      }),
    count: (w) => prisma.webhook.count({ where: w })
  });
  return Response.json(result);
};

/** POST /webhooks — crea un webhook (admin). */
export const create: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();

  const body = await parseBody(req, webhookCreateSchema);
  const secret = body.secret || randomBytes(24).toString('hex');

  const webhook = await prisma.webhook.create({
    data: {
      url: body.url,
      secret,
      events: body.events
    }
  });

  await logAudit(ctx.user.id, 'webhook.created', 'webhook', webhook.id);
  // El secret se devuelve solo en la creación.
  return Response.json({ webhook: { ...webhook, secret } }, { status: 201 });
};

/** GET /webhooks/:id — detalle (admin). */
export const get: Handler = async (_req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();

  const id = ctx.params.id as string;
  const webhook = await prisma.webhook.findUnique({
    where: { id },
    select: {
      id: true,
      url: true,
      events: true,
      active: true,
      createdAt: true,
      updatedAt: true
    }
  });
  if (!webhook) throw Errors.notFound('Webhook');
  return Response.json({ webhook });
};

/** PATCH /webhooks/:id — actualiza (admin). */
export const update: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();

  const id = ctx.params.id as string;
  const existing = await prisma.webhook.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Webhook');

  const body = await parseBody(req, webhookCreateSchema.partial().extend({
    active: z.boolean().optional()
  }));

  const data: Record<string, unknown> = {};
  if (body.url !== undefined) data.url = body.url;
  if (body.events !== undefined) data.events = body.events;
  if (body.secret !== undefined) data.secret = body.secret;
  if (body.active !== undefined) data.active = body.active;

  const webhook = await prisma.webhook.update({ where: { id }, data });
  await logAudit(ctx.user.id, 'webhook.updated', 'webhook', id);
  return Response.json({ webhook });
};

/** DELETE /webhooks/:id — elimina (admin). */
export const remove: Handler = async (_req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();

  const id = ctx.params.id as string;
  const existing = await prisma.webhook.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Webhook');

  await prisma.webhook.delete({ where: { id } });
  await logAudit(ctx.user.id, 'webhook.deleted', 'webhook', id);
  return Response.json({ deleted: true });
};

export const webhookHandlers = {
  list: wrap(list, { auth: 'admin', rate: 'api' }),
  create: wrap(create, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'webhook.created', entity: 'webhook' }
  }),
  get: wrap(get, { auth: 'admin', rate: 'api' }),
  update: wrap(update, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'webhook.updated', entity: 'webhook' }
  }),
  remove: wrap(remove, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'webhook.deleted', entity: 'webhook' }
  })
};
