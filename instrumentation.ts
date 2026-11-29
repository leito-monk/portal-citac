import { startSocketServer } from '@/lib/socket/server';

/**
 * Hook de instrumentación de Next.js 14: se exporta `register` directamente.
 * Arranca el servidor Socket.io en el runtime Node.js (mismo proceso que Next.js).
 */
export function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    startSocketServer();
  }
}
