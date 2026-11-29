/**
 * Hook de instrumentación de Next.js 14 (requiere
 * `experimental.instrumentationHook: true` en next.config.mjs).
 *
 * El import es dinámico y está dentro del guard de runtime para que el bundle
 * Edge no intente resolver módulos Node (`http`, socket.io, Prisma).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startSocketServer } = await import('@/lib/socket/server');
    startSocketServer();
  }
}
