import type { Role } from '@prisma/client';

export interface AccessContext {
  /** ID del usuario que intenta la acción (si se conoce). */
  userId?: string;
  /** ID del dueño del recurso (para acciones de edición). */
  ownerId?: string;
}

const VIEWER_ALLOWED: RegExp[] = [
  /^\/$/,
  /^\/companies(\/|$)/,
  /^\/directives(\/|$)/,
  /^\/announcements(\/|$)/,
  /^\/missions(\/|$)/,
  /^\/meetings(\/|$)/
];

/**
 * RBAC por rol y ruta.
 *
 * Reglas:
 * - `/admin/*` → solo `admin`.
 * - Si se indica `ownerId` y el actor no es el dueño ni admin → denegado.
 * - `viewer` → solo rutas de lectura pública.
 * - `participante_ar` / `participante_cn` → todo lo no-admin.
 */
export function canAccess(
  role: Role | string,
  path: string,
  ctx: AccessContext = {}
): boolean {
  if (path.startsWith('/admin')) return role === 'admin';

  if (ctx.ownerId && role !== 'admin' && ctx.userId !== ctx.ownerId) {
    return false;
  }

  if (role === 'admin') return true;

  if (role === 'viewer') {
    return VIEWER_ALLOWED.some((re) => re.test(path));
  }

  return role === 'participante_ar' || role === 'participante_cn';
}

export function canCreateMeeting(role: Role | string): boolean {
  return role === 'admin' || role === 'participante_ar';
}

export function canManageCompany(
  role: Role | string,
  ownerId: string | null,
  userId: string
): boolean {
  if (role === 'admin') return true;
  if (role === 'participante_cn' && ownerId === userId) return true;
  return false;
}
