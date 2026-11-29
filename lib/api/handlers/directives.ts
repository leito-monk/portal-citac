import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, paginate, wrap, type Handler } from '../helpers';
import { directiveCreateSchema, directiveUpdateSchema } from '@/lib/schemas';
import { logAudit } from '@/lib/audit';

/** GET /directives — directivas publicadas (todas para admin). */
export const list: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const where =
    ctx.user.role === 'admin' ? {} : { published: true };

  const result = await paginate(req, {
    where,
    findMany: (args) => prisma.directive.findMany(args),
    count: (w) => prisma.directive.count({ where: w })
  });
  return Response.json(result);
};

/** POST /directives — crea una directiva (admin). */
export const create: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const body = await parseBody(req, directiveCreateSchema);

  const directive = await prisma.directive.create({
    data: {
      title: body.title,
      titleZh: body.titleZh ?? null,
      category: body.category,
      contentMd: body.contentMd,
      contentMdZh: body.contentMdZh ?? null,
      createdBy: ctx.user.id
    }
  });

  await logAudit(ctx.user.id, 'directive.created', 'directive', directive.id);
  return Response.json({ directive }, { status: 201 });
};

/** GET /directives/:id — detalle. */
export const get: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const directive = await prisma.directive.findUnique({ where: { id } });
  if (!directive) throw Errors.notFound('Directive');
  if (!directive.published && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }
  return Response.json({ directive });
};

/** PATCH /directives/:id — actualiza (admin). */
export const update: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const id = ctx.params.id as string;
  const existing = await prisma.directive.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Directive');

  const body = await parseBody(req, directiveUpdateSchema);
  const data: Record<string, unknown> = {};
  if (body.title !== undefined) data.title = body.title;
  if (body.titleZh !== undefined) data.titleZh = body.titleZh;
  if (body.category !== undefined) data.category = body.category;
  if (body.contentMd !== undefined) data.contentMd = body.contentMd;
  if (body.contentMdZh !== undefined) data.contentMdZh = body.contentMdZh;

  const directive = await prisma.directive.update({ where: { id }, data });
  await logAudit(ctx.user.id, 'directive.updated', 'directive', id);
  return Response.json({ directive });
};

/** POST /directives/:id/publish — publica (admin). */
export const publish: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const id = ctx.params.id as string;
  const existing = await prisma.directive.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Directive');

  const directive = await prisma.directive.update({
    where: { id },
    data: { published: true, publishedAt: new Date() }
  });

  await logAudit(ctx.user.id, 'directive.published', 'directive', id);
  return Response.json({ directive });
};

/** DELETE /directives/:id — elimina (admin). */
export const remove: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'admin') throw Errors.forbidden();
  const id = ctx.params.id as string;
  const existing = await prisma.directive.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Directive');

  await prisma.directive.delete({ where: { id } });
  await logAudit(ctx.user.id, 'directive.deleted', 'directive', id);
  return Response.json({ deleted: true });
};

export const directiveHandlers = {
  list: wrap(list, { auth: 'user', rate: 'api' }),
  create: wrap(create, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'directive.created', entity: 'directive' }
  }),
  get: wrap(get, { auth: 'user', rate: 'api' }),
  update: wrap(update, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'directive.updated', entity: 'directive' }
  }),
  publish: wrap(publish, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'directive.published', entity: 'directive' }
  }),
  remove: wrap(remove, {
    auth: 'admin',
    rate: 'api',
    audit: { action: 'directive.deleted', entity: 'directive' }
  })
};
