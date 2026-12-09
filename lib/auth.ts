import { prisma } from '@/lib/prisma';
import { verifyToken } from '@/lib/jwt';
import { isDevLoginEnabled } from '@/lib/dev-login';
import type { Role } from '@prisma/client';

export interface ApiUser {
  id: string;
  /** Null para usuarios que entraron por WeChat (no hay email). */
  email: string | null;
  name: string;
  role: Role;
  orgName: string | null;
  orgType: string | null;
  country: string;
  avatarUrl: string | null;
}

function toApiUser(u: {
  id: string;
  email: string | null;
  name: string;
  role: Role;
  orgName: string | null;
  orgType: string | null;
  country: string;
  avatarUrl: string | null;
}): ApiUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    orgName: u.orgName,
    orgType: u.orgType,
    country: u.country,
    avatarUrl: u.avatarUrl
  };
}

function parseCookies(header: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

/**
 * Resuelve el usuario de la petición.
 *
 * Dos vías (en este orden):
 * 1. `Authorization: Bearer <access token>` — JWT HS256 (type=access).
 *    Es la vía usada por la API REST externa y por los tests de integración.
 * 2. Cookie de sesión de NextAuth v5 (`authjs.session-token`) — también un
 *    JWT HS256 firmado con AUTH_SECRET, así se decodifica sin next/headers
 *    y funciona igual en Next.js y en la app Express de tests.
 */
export async function getSessionUser(req: Request): Promise<ApiUser | null> {
  // Bypass para tests E2E y acceso local: cookie e2e_email resuelve el usuario.
  if (isDevLoginEnabled()) {
    const cookieHeader = req.headers.get('cookie');
    if (cookieHeader) {
      const email = parseCookies(cookieHeader)['e2e_email'];
      if (email) {
        const role = (parseCookies(cookieHeader)['e2e_role'] || 'viewer') as Role;
        const user = await prisma.user.upsert({
          where: { email },
          update: {},
          create: { email, name: email.split('@')[0] || 'e2e', role }
        });
        if (user) return toApiUser(user);
      }
    }
  }

  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    const payload = await verifyToken(token);
    if (payload && payload.type === 'access' && payload.sub) {
      const user = await prisma.user.findUnique({ where: { id: String(payload.sub) } });
      if (user) return toApiUser(user);
    }
    return null;
  }

  const cookieHeader = req.headers.get('cookie');
  if (cookieHeader) {
    const cookies = parseCookies(cookieHeader);
    const sessionToken =
      cookies['authjs.session-token'] || cookies['__Secure-authjs.session-token'];
    if (sessionToken) {
      const payload = await verifyToken(sessionToken);
      // La identidad es el id de usuario (token.sub), no el email:
      // los usuarios de WeChat no tienen email.
      if (payload && payload.sub) {
        const user = await prisma.user.findUnique({
          where: { id: String(payload.sub) }
        });
        if (user) return toApiUser(user);
      }
    }
  }

  return null;
}
