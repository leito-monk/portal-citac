import { z } from 'zod';
import { ApiError, Errors, errorResponse } from './errors';
import { getSessionUser, type ApiUser } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import { logAudit } from '@/lib/audit';

export interface HandlerCtx {
  user: ApiUser | null;
  params: Record<string, string | string[]>;
  /** Populado por `wrap()` con el rate limit restante (para headers). */
  __rlRemaining?: number;
}

export type Handler = (req: Request, ctx: HandlerCtx) => Promise<Response>;

/** Valida el body JSON contra un schema zod. */
export async function parseBody<T extends z.ZodTypeAny>(
  req: Request,
  schema: T
): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw Errors.validation('Body must be valid JSON.');
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw Errors.validation(result.error.issues);
  }
  return result.data;
}

/** Valida query params contra un schema zod. */
export function parseQuery<T extends z.ZodTypeAny>(
  req: Request,
  schema: T
): z.infer<T> {
  const sp = new URL(req.url).searchParams;
  const obj: Record<string, string> = {};
  for (const [k, v] of sp.entries()) obj[k] = v;
  const result = schema.safeParse(obj);
  if (!result.success) throw Errors.validation(result.error.issues);
  return result.data;
}

export interface Pagination {
  cursor: string | null;
  limit: number;
}

/** orderBy compatible con Prisma (lista de campos con dirección). */
export type PrismaOrderBy = Array<Record<string, 'asc' | 'desc'>>;

export function getPagination(req: Request): Pagination {
  const sp = new URL(req.url).searchParams;
  const rawLimit = parseInt(sp.get('limit') || '20', 10);
  const limit = Math.min(Math.max(Number.isFinite(rawLimit) ? rawLimit : 20, 1), 100);
  const cursor = sp.get('cursor');
  return { cursor: cursor || null, limit };
}

interface CursorData {
  t: string; // ISO createdAt
  id: string;
}

function encodeCursor(d: CursorData): string {
  return Buffer.from(JSON.stringify(d)).toString('base64url');
}

function decodeCursor(cursor: string): CursorData {
  try {
    const d = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    if (typeof d.t !== 'string' || typeof d.id !== 'string') throw new Error('bad cursor');
    return d as CursorData;
  } catch {
    throw Errors.validation('Invalid cursor.');
  }
}

/**
 * Cursor pagination sobre `createdAt desc, id desc`.
 * Devuelve `{ data, next_cursor, total }`.
 */
export async function paginate<TItem extends { id: string; createdAt: Date }>(
  req: Request,
  opts: {
    where: Record<string, unknown>;
    countWhere?: Record<string, unknown>;
    findMany: (args: {
      where: Record<string, unknown>;
      orderBy: PrismaOrderBy;
      take: number;
    }) => Promise<TItem[]>;
    count: (where: Record<string, unknown>) => Promise<number>;
  }
): Promise<{ data: TItem[]; next_cursor: string | null; total: number }> {
  const { cursor, limit } = getPagination(req);

  let where = { ...opts.where };
  if (cursor) {
    const c = decodeCursor(cursor);
    where = {
      ...opts.where,
      OR: [
        { createdAt: { lt: new Date(c.t) } },
        { createdAt: new Date(c.t), id: { lt: c.id } }
      ]
    };
  }

  const items = await opts.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1
  });

  const hasMore = items.length > limit;
  const data = hasMore ? items.slice(0, limit) : items;
  const total = await opts.count(opts.countWhere ?? opts.where);

  const next_cursor =
    hasMore && data.length > 0
      ? encodeCursor({ t: data[data.length - 1].createdAt.toISOString(), id: data[data.length - 1].id })
      : null;

  return { data, next_cursor, total };
}

/**
 * Envoltorio común de cada handler:
 * auth → rate limit → handler → manejo de errores → headers de rate limit.
 */
export function wrap(
  handler: Handler,
  opts: {
    auth?: 'public' | 'user' | 'admin';
    rate?: 'auth' | 'api';
    audit?: { action: string; entity: string; entityId?: (ctx: HandlerCtx) => string | undefined };
  } = {}
): Handler {
  return async (req, ctx) => {
    const url = new URL(req.url);
    const key =
      (ctx.user?.id || req.headers.get('x-forwarded-for') || 'anon') +
      ':' +
      req.method +
      ':' +
      url.pathname;

    if (opts.rate) {
      const limit =
        opts.rate === 'auth'
          ? parseInt(process.env.RATE_LIMIT_AUTH || '10', 10)
          : parseInt(process.env.RATE_LIMIT_API || '100', 10);
      const rl = rateLimit(key, limit);
      if (!rl.allowed) {
        const res = errorResponse(Errors.rateLimited(rl.retryAfterMs));
        res.headers.set('X-RateLimit-Remaining', '0');
        res.headers.set('Retry-After', String(Math.ceil(rl.retryAfterMs / 1000)));
        return res;
      }
      ctx.__rlRemaining = rl.remaining;
    }

    if (opts.auth === 'user' || opts.auth === 'admin') {
      const user = await getSessionUser(req);
      if (!user) {
        const res = errorResponse(Errors.unauthorized());
        if (ctx.__rlRemaining != null) res.headers.set('X-RateLimit-Remaining', String(ctx.__rlRemaining));
        return res;
      }
      if (opts.auth === 'admin' && user.role !== 'admin') {
        const res = errorResponse(Errors.forbidden());
        if (ctx.__rlRemaining != null) res.headers.set('X-RateLimit-Remaining', String(ctx.__rlRemaining));
        return res;
      }
      ctx.user = user;
    }

    let res: Response;
    try {
      res = await handler(req, ctx);
    } catch (err) {
      res = errorResponse(err);
    }

    if (ctx.__rlRemaining != null) {
      res.headers.set('X-RateLimit-Remaining', String(ctx.__rlRemaining));
    }

    if (opts.audit && ctx.user) {
      await logAudit(ctx.user.id, opts.audit.action, opts.audit.entity, opts.audit.entityId?.(ctx));
    }

    return res;
  };
}
