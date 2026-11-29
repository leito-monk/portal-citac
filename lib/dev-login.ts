/**
 * Acceso local sin Google OAuth.
 *
 * Solo se habilita fuera de producción y cuando `E2E=1` o `DEV_LOGIN=1`.
 * Las cookies que fija el panel son las mismas que ya usa el bypass de tests,
 * por lo que no hace falta crear sesiones NextAuth ni contraseñas.
 */

export type DevRole = 'admin' | 'participante_ar' | 'participante_cn' | 'viewer';

export interface DevAccount {
  key: 'admin' | 'ar' | 'cn' | 'viewer';
  email: string;
  role: DevRole;
  name: string;
  country?: 'AR' | 'CN';
}

/** Usuarios de la semilla, más un viewer que se crea al primer acceso. */
export const DEV_ACCOUNTS: readonly DevAccount[] = [
  { key: 'admin', email: 'admin@citac.org', role: 'admin', name: 'Ana Torres', country: 'AR' },
  {
    key: 'ar',
    email: 'maria.gomez@empresaar.com',
    role: 'participante_ar',
    name: 'María Gómez',
    country: 'AR'
  },
  { key: 'cn', email: 'li.wang@stepfun.cn', role: 'participante_cn', name: 'Li Wang', country: 'CN' },
  { key: 'viewer', email: 'viewer@citac.org', role: 'viewer', name: 'Viewer CITAC', country: 'AR' }
];

/**
 * `E2E=1` es el flag de tests y funciona también con el build de producción
 * que usa Playwright. `DEV_LOGIN` es solo para desarrollo y se ignora en
 * producción. Ninguno de los dos debe configurarse en un despliegue real.
 */
export function isDevLoginEnabled(): boolean {
  return (
    process.env.E2E === '1' ||
    (process.env.NODE_ENV !== 'production' && process.env.DEV_LOGIN === '1')
  );
}

/** Evita redirects abiertos desde el parámetro `from`. */
export function safeRedirect(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/dashboard';
  return value;
}
