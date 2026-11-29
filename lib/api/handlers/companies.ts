import { prisma } from '@/lib/prisma';
import { Errors } from '../errors';
import { parseBody, paginate, wrap, type Handler } from '../helpers';
import {
  companyCreateSchema,
  companyUpdateSchema,
  productCreateSchema,
  productUpdateSchema
} from '@/lib/schemas';
import { logAudit } from '@/lib/audit';
import { canManageCompany } from '@/lib/rbac';

function assertCanManage(user: { role: string; id: string } | null, ownerId: string | null) {
  if (!user) throw Errors.unauthorized();
  if (!canManageCompany(user.role, ownerId, user.id)) {
    throw Errors.forbidden();
  }
}

/** GET /companies — directorio de empresas. */
export const list: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const result = await paginate(req, {
    where: {},
    findMany: (args) => prisma.company.findMany(args),
    count: (where) => prisma.company.count({ where })
  });
  return Response.json(result);
};

/** POST /companies — registra una empresa (participante CN o admin). */
export const create: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  if (ctx.user.role !== 'participante_cn' && ctx.user.role !== 'admin') {
    throw Errors.forbidden();
  }
  const body = await parseBody(req, companyCreateSchema);

  const company = await prisma.company.create({
    data: {
      name: body.name,
      nameZh: body.nameZh ?? null,
      sector: body.sector ?? null,
      description: body.description ?? null,
      descriptionZh: body.descriptionZh ?? null,
      website: body.website ?? null,
      contactEmail: body.contactEmail ?? null,
      contactPhone: body.contactPhone ?? null,
      logoUrl: body.logoUrl ?? null,
      country: body.country ?? 'CN',
      createdBy: ctx.user.id
    }
  });

  await logAudit(ctx.user.id, 'company.created', 'company', company.id);
  return Response.json({ company }, { status: 201 });
};

/** GET /companies/:id — detalle con productos. */
export const get: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const id = ctx.params.id as string;
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      products: { orderBy: { createdAt: 'asc' } },
      owner: { select: { id: true, name: true, email: true } }
    }
  });
  if (!company) throw Errors.notFound('Company');
  return Response.json({ company });
};

/** PATCH /companies/:id — actualiza (dueño CN o admin). */
export const update: Handler = async (req, ctx) => {
  const id = ctx.params.id as string;
  const existing = await prisma.company.findUnique({ where: { id } });
  if (!existing) throw Errors.notFound('Company');
  assertCanManage(ctx.user, existing.createdBy);

  const body = await parseBody(req, companyUpdateSchema);
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = body.name;
  if (body.nameZh !== undefined) data.nameZh = body.nameZh;
  if (body.sector !== undefined) data.sector = body.sector;
  if (body.description !== undefined) data.description = body.description;
  if (body.descriptionZh !== undefined) data.descriptionZh = body.descriptionZh;
  if (body.website !== undefined) data.website = body.website;
  if (body.contactEmail !== undefined) data.contactEmail = body.contactEmail;
  if (body.contactPhone !== undefined) data.contactPhone = body.contactPhone;
  if (body.logoUrl !== undefined) data.logoUrl = body.logoUrl;
  if (body.country !== undefined) data.country = body.country;

  const company = await prisma.company.update({ where: { id }, data });
  await logAudit(ctx.user!.id, 'company.updated', 'company', id);
  return Response.json({ company });
};

/** POST /companies/:id/products — crea un producto (dueño o admin). */
export const createProduct: Handler = async (req, ctx) => {
  const id = ctx.params.id as string;
  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) throw Errors.notFound('Company');
  assertCanManage(ctx.user, company.createdBy);

  const body = await parseBody(req, productCreateSchema);
  const product = await prisma.product.create({
    data: {
      companyId: id,
      name: body.name,
      nameZh: body.nameZh ?? null,
      description: body.description ?? null,
      descriptionZh: body.descriptionZh ?? null,
      category: body.category ?? null,
      imageUrl: body.imageUrl ?? null,
      datasheetUrl: body.datasheetUrl ?? null,
      priceRange: body.priceRange ?? null
    }
  });

  await logAudit(ctx.user!.id, 'product.created', 'product', product.id);
  return Response.json({ product }, { status: 201 });
};

/** PATCH /companies/:id/products/:productId — actualiza producto. */
export const updateProduct: Handler = async (req, ctx) => {
  const id = ctx.params.id as string;
  const productId = ctx.params.productId as string;
  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) throw Errors.notFound('Company');
  assertCanManage(ctx.user, company.createdBy);

  const existing = await prisma.product.findUnique({ where: { id: productId } });
  if (!existing || existing.companyId !== id) throw Errors.notFound('Product');

  const body = await parseBody(req, productUpdateSchema);
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = body.name;
  if (body.nameZh !== undefined) data.nameZh = body.nameZh;
  if (body.description !== undefined) data.description = body.description;
  if (body.descriptionZh !== undefined) data.descriptionZh = body.descriptionZh;
  if (body.category !== undefined) data.category = body.category;
  if (body.imageUrl !== undefined) data.imageUrl = body.imageUrl;
  if (body.datasheetUrl !== undefined) data.datasheetUrl = body.datasheetUrl;
  if (body.priceRange !== undefined) data.priceRange = body.priceRange;

  const product = await prisma.product.update({ where: { id: productId }, data });
  await logAudit(ctx.user!.id, 'product.updated', 'product', productId);
  return Response.json({ product });
};

/** DELETE /companies/:id/products/:productId — elimina producto. */
export const deleteProduct: Handler = async (req, ctx) => {
  const id = ctx.params.id as string;
  const productId = ctx.params.productId as string;
  const company = await prisma.company.findUnique({ where: { id } });
  if (!company) throw Errors.notFound('Company');
  assertCanManage(ctx.user, company.createdBy);

  const existing = await prisma.product.findUnique({ where: { id: productId } });
  if (!existing || existing.companyId !== id) throw Errors.notFound('Product');

  await prisma.product.delete({ where: { id: productId } });
  await logAudit(ctx.user!.id, 'product.deleted', 'product', productId);
  return Response.json({ deleted: true });
};

export const companyHandlers = {
  list: wrap(list, { auth: 'user', rate: 'api' }),
  create: wrap(create, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'company.created', entity: 'company' }
  }),
  get: wrap(get, { auth: 'user', rate: 'api' }),
  update: wrap(update, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'company.updated', entity: 'company' }
  }),
  createProduct: wrap(createProduct, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'product.created', entity: 'product' }
  }),
  updateProduct: wrap(updateProduct, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'product.updated', entity: 'product' }
  }),
  deleteProduct: wrap(deleteProduct, {
    auth: 'user',
    rate: 'api',
    audit: { action: 'product.deleted', entity: 'product' }
  })
};
