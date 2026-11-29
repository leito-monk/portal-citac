/**
 * Setup global de Vitest (setupFiles).
 *
 * Se ejecuta ANTES de importar cualquier módulo de la app, por eso
 * aquí fijamos el entorno:
 * 1. DATABASE_URL → TEST_DATABASE_URL (si existe) para no tocar la BD de dev.
 * 2. Rate limits muy altos para que los tests no reciban 429.
 * 3. AUTH_SECRET estable (los tests firman/verifican JWTs con él).
 */

// Vitest no carga .env en process.env: fijamos un default de TEST_DATABASE_URL
// si no viene del shell, y apuntamos DATABASE_URL a la BD de tests.
process.env.TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  'postgresql://citac:citac@localhost:5432/portal_citac_test?schema=public';

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
}

process.env.RATE_LIMIT_API = '100000';
process.env.RATE_LIMIT_AUTH = '100000';
process.env.AUTH_SECRET = process.env.AUTH_SECRET || 'test-secret-citac';
