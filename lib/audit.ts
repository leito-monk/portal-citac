import { prisma } from '@/lib/prisma';

/**
 * Log de auditoría: quién creó/editó qué, cuándo.
 * Nunca lanza: la auditoría no debe romper la operación principal.
 */
export async function logAudit(
  actorId: string | null,
  action: string,
  entity: string,
  entityId?: string,
  meta?: Record<string, unknown>
): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId,
        action,
        entity,
        entityId: entityId ?? null,
        meta: (meta ?? undefined) as object | undefined
      }
    });
  } catch (err) {
    console.error('[audit] failed to write audit log', err);
  }
}
