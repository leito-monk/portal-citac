import { auth } from '@/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { isDevLoginEnabled } from '@/lib/dev-login';
import type { Role } from '@prisma/client';

export interface SessionUser {
  id: string;
  /** Null para usuarios que entraron por WeChat (no hay email). */
  email: string | null;
  name?: string | null;
  image?: string | null;
  role: string;
}

/**
 * Bypass de auth para tests E2E y acceso local: con `E2E=1` o `DEV_LOGIN=1`
 * fuera de producción, la cookie `e2e_email` (+ `e2e_role` opcional)
 * resuelve el usuario por email (upsert). Nunca activo en producción.
 */
async function getE2eUser(): Promise<SessionUser | null> {
  if (!isDevLoginEnabled()) return null;
  const email = cookies().get('e2e_email')?.value;
  if (!email) return null;
  const role = (cookies().get('e2e_role')?.value || 'viewer') as Role;
  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name: email.split('@')[0] || 'e2e', role }
  });
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.avatarUrl,
    role: user.role
  };
}

/**
 * Resuelve el usuario de la sesión actual (NextAuth v5).
 * Devuelve `null` si no hay sesión.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const e2e = await getE2eUser();
  if (e2e) return e2e;
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    email: session.user.email ?? null,
    name: session.user.name ?? null,
    image: session.user.image ?? null,
    role: session.user.role || 'viewer'
  };
}

/** Exige sesión; redirige a /login si no hay. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect('/login');
  return user;
}

/** Exige rol admin; redirige a /dashboard si no. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== 'admin') redirect('/dashboard');
  return user;
}
