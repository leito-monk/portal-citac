import { prisma } from '@/lib/prisma';
import { signToken } from '@/lib/jwt';
import { Errors } from '../errors';
import { parseBody, wrap, type Handler } from '../helpers';
import { onboardingSchema, refreshSchema } from '@/lib/schemas';
import { logAudit } from '@/lib/audit';

/** GET /auth/me — usuario actual. */
export const me: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  return Response.json({ user: ctx.user });
};

/** POST /auth/onboarding — completa el perfil tras el primer login. */
export const onboarding: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const body = await parseBody(req, onboardingSchema);

  const user = await prisma.user.update({
    where: { id: ctx.user.id },
    data: {
      name: body.name,
      orgName: body.orgName ?? null,
      orgType: body.orgType ?? null,
      country: body.country
    }
  });

  await logAudit(ctx.user.id, 'user.onboarded', 'user', user.id);

  return Response.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      orgName: user.orgName,
      orgType: user.orgType,
      country: user.country,
      avatarUrl: user.avatarUrl
    }
  });
};

/**
 * POST /auth/refresh — intercambia un refresh token por un nuevo par
 * access/refresh (rotación).
 */
export const refresh: Handler = async (req) => {
  const body = await parseBody(req, refreshSchema);
  const { verifyToken } = await import('@/lib/jwt');
  const payload = await verifyToken(body.refreshToken);
  if (!payload || payload.type !== 'refresh' || !payload.sub) {
    throw Errors.unauthorized();
  }

  const user = await prisma.user.findUnique({ where: { id: String(payload.sub) } });
  if (!user) throw Errors.unauthorized();

  const accessToken = await signToken(
    { type: 'access', sub: user.id, email: user.email, role: user.role },
    60 * 60 // 1 h
  );
  const refreshToken = await signToken(
    { type: 'refresh', sub: user.id, email: user.email },
    30 * 24 * 60 * 60 // 30 días
  );

  return Response.json({
    accessToken,
    refreshToken,
    expiresIn: 3600,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      orgName: user.orgName,
      orgType: user.orgType,
      country: user.country,
      avatarUrl: user.avatarUrl
    }
  });
};

/** PATCH /auth/me — edita el perfil del usuario autenticado. */
export const updateProfile: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const body = await parseBody(req, onboardingSchema);

  const user = await prisma.user.update({
    where: { id: ctx.user.id },
    data: {
      name: body.name,
      orgName: body.orgName ?? null,
      orgType: body.orgType ?? null,
      country: body.country
    }
  });

  return Response.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      orgName: user.orgName,
      orgType: user.orgType,
      country: user.country,
      avatarUrl: user.avatarUrl
    }
  });
};

/**
 * POST /auth/token — emite un access JWT (1 h) para el handshake de socket.io.
 * El cliente ya está autenticado por cookie de sesión o Bearer token.
 */
export const token: Handler = async (req, ctx) => {
  if (!ctx.user) throw Errors.unauthorized();
  const accessToken = await signToken(
    { type: 'access', sub: ctx.user.id, email: ctx.user.email, role: ctx.user.role },
    60 * 60 // 1 h
  );
  return Response.json({ accessToken, expiresIn: 3600 });
};

export const authHandlers = {
  me: wrap(me, { auth: 'user' }),
  updateProfile: wrap(updateProfile, {
    auth: 'user',
    rate: 'auth',
    audit: { action: 'user.updated', entity: 'user' }
  }),
  token: wrap(token, { auth: 'user', rate: 'auth' }),
  onboarding: wrap(onboarding, {
    auth: 'user',
    rate: 'auth',
    audit: { action: 'user.onboarded', entity: 'user' }
  }),
  refresh: wrap(refresh, { rate: 'auth' })
};
