import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEV_ACCOUNTS, isDevLoginEnabled, safeRedirect } from '@/lib/dev-login';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('acceso local sin Google', () => {
  it('E2E=1 funciona también con el build de producción (Playwright)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('E2E', '1');
    vi.stubEnv('DEV_LOGIN', '');
    expect(isDevLoginEnabled()).toBe(true);
  });

  it('DEV_LOGIN se ignora en producción', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('E2E', '');
    vi.stubEnv('DEV_LOGIN', '1');
    expect(isDevLoginEnabled()).toBe(false);
  });

  it('se habilita en desarrollo con DEV_LOGIN=1', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('E2E', '');
    vi.stubEnv('DEV_LOGIN', '1');
    expect(isDevLoginEnabled()).toBe(true);
  });

  it('se habilita en desarrollo con E2E=1', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('E2E', '1');
    vi.stubEnv('DEV_LOGIN', '');
    expect(isDevLoginEnabled()).toBe(true);
  });

  it('permite los cuatro perfiles de la semilla', () => {
    expect(DEV_ACCOUNTS.map((a) => a.key)).toEqual(['admin', 'ar', 'cn', 'viewer']);
  });

  it('sanea el redirect para evitar URLs externas', () => {
    expect(safeRedirect('/dashboard')).toBe('/dashboard');
    expect(safeRedirect('//evil.test')).toBe('/dashboard');
    expect(safeRedirect('https://evil.test')).toBe('/dashboard');
    expect(safeRedirect(null)).toBe('/dashboard');
  });
});
