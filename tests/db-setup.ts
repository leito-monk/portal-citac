/**
 * Preparación de la base de datos de tests (se ejecuta con `tsx` antes de
 * `vitest run tests/integration`):
 *
 *   1. Crea la BD `portal_citac_test` si no existe (conecta a `postgres`).
 *   2. Aplica el schema con `prisma db push` usando TEST_DATABASE_URL.
 *
 * Es idempotente: si la BD ya existe, `db push` solo sincroniza el schema.
 */
import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ||
  'postgresql://citac:citac@localhost:5432/portal_citac_test?schema=public';

// URL de la BD de control (sin la base de datos) para crear la BD si falta.
const ADMIN_URL = TEST_DATABASE_URL.replace(/\/[^/?]+(\?.*)?$/, '/postgres$1');

async function ensureDatabase(): Promise<void> {
  const admin = new PrismaClient({ datasources: { db: { url: ADMIN_URL } } });
  try {
    const dbName = new URL(TEST_DATABASE_URL).pathname.slice(1);
    // Escapar comillas simples para el literal SQL (identificadores van entre comillas dobles).
    const sqlLiteral = `'${dbName.replace(/'/g, "''")}'`;
    const rows: Array<{ exists: boolean }> = await admin.$queryRawUnsafe(
      `SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = ${sqlLiteral}) AS exists`
    );
    if (!rows[0]?.exists) {
      console.log(`📦 Creando base de datos "${dbName}"...`);
      await admin.$executeRawUnsafe(`CREATE DATABASE "${dbName}"`);
    } else {
      console.log(`✅ Base de datos "${dbName}" ya existe.`);
    }
  } finally {
    await admin.$disconnect();
  }
}

async function main(): Promise<void> {
  await ensureDatabase();
  console.log('🔧 Aplicando schema (prisma db push)...');
  execSync('npx prisma db push --skip-generate', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL }
  });
  console.log('✅ Base de datos de tests lista.');
}

main().catch((err) => {
  console.error('❌ Error preparando la BD de tests:', err);
  process.exit(1);
});
