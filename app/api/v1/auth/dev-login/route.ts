import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { errorResponse, Errors } from '@/lib/api/errors';
import {
  DEV_ACCOUNTS,
  isDevLoginEnabled,
  safeRedirect
} from '@/lib/dev-login';

const devLoginSchema = z.object({
  account: z.enum(['admin', 'ar', 'cn', 'viewer']),
  from: z.string().optional(),
  locale: z.enum(['es', 'zh-CN']).optional()
});

/**
 * POST /api/v1/auth/dev-login — acceso local sin Google OAuth.
 * Solo disponible en development con E2E=1 o DEV_LOGIN=1.
 */
export async function POST(req: NextRequest) {
  if (!isDevLoginEnabled()) {
    return errorResponse(Errors.notFound('Dev login'));
  }

  const body = await req.json().catch(() => null);
  const parsed = devLoginSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(Errors.validation(parsed.error.flatten()));
  }

  const account = DEV_ACCOUNTS.find((a) => a.key === parsed.data.account);
  if (!account) {
    return errorResponse(Errors.notFound('Dev account'));
  }

  // El bypass resuelve el usuario por email; nos aseguramos de que exista y
  // tenga el rol esperado también en una BD recién sembrada.
  await prisma.user.upsert({
    where: { email: account.email },
    update: { name: account.name, role: account.role, country: account.country ?? 'AR' },
    create: {
      email: account.email,
      name: account.name,
      role: account.role,
      country: account.country ?? 'AR'
    }
  });

  const response = NextResponse.json({
    ok: true,
    redirect: safeRedirect(parsed.data.from)
  });
  response.cookies.set('e2e_email', account.email, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/'
  });
  response.cookies.set('e2e_role', account.role, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/'
  });
  response.cookies.set('citac_locale', parsed.data.locale ?? 'es', {
    httpOnly: false,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365
  });
  return response;
}
