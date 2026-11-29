import { auth } from '@/auth';
import { NextResponse, type NextRequest } from 'next/server';
import { isDevLoginEnabled } from '@/lib/dev-login';

/**
 * Middleware:
 * 1. Locale: si no hay cookie `citac_locale`, la fija según `Accept-Language`
 *    (zh* → zh-CN, resto → es). El toggle del header la sobrescribe.
 * 2. Auth: páginas protegidas redirigen a /login; /admin exige rol admin.
 *    La API REST (/api/v1) gestiona su propio auth y devuelve 401 JSON.
 */

function localeFromAcceptLanguage(header: string | null): 'es' | 'zh-CN' {
  if (!header) return 'es';
  const first = header.split(',')[0]?.trim().toLowerCase() || '';
  return first.startsWith('zh') ? 'zh-CN' : 'es';
}

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // 1) Cookie de locale
  const res = NextResponse.next();
  const existing = req.cookies.get('citac_locale')?.value;
  if (existing !== 'es' && existing !== 'zh-CN') {
    res.cookies.set('citac_locale', localeFromAcceptLanguage(req.headers.get('accept-language')), {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      httpOnly: false,
      sameSite: 'lax'
    });
  }

  // 2) Guards de auth
  // Bypass para tests E2E y acceso local: la cookie `e2e_email`
  // (+ `e2e_role`) cuenta como sesión. El rol se lee de la cookie porque el
  // middleware (edge runtime) no puede consultar la base de datos.
  const devBypass = isDevLoginEnabled();
  const e2eEmail = devBypass ? req.cookies.get('e2e_email')?.value : undefined;
  const e2eRole = devBypass ? req.cookies.get('e2e_role')?.value : undefined;
  const user =
    req.auth?.user ??
    (e2eEmail ? { email: e2eEmail, role: e2eRole || 'viewer' } : null);
  const isPublic =
    pathname === '/' ||
    pathname === '/empresas' ||
    pathname === '/login' ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/api/v1');

  if (!isPublic && !user) {
    const url = new URL('/login', req.nextUrl.origin);
    if (pathname !== '/onboarding') url.searchParams.set('from', pathname);
    return NextResponse.redirect(url);
  }

  if (pathname.startsWith('/admin') && user && user.role !== 'admin') {
    return NextResponse.redirect(new URL('/dashboard', req.nextUrl.origin));
  }

  return res;
});

export const config = {
  matcher: [
    // Todas las rutas excepto assets estáticos
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?)).*)'
  ]
};
