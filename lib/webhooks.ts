import { createHmac } from 'crypto';
import { prisma } from '@/lib/prisma';

export interface WebhookDeliveryResult {
  webhookId: string;
  ok: boolean;
  status?: number;
  error?: string;
}

/** Firma HMAC-SHA256 del body (header `X-CITAC-Signature: sha256=<hex>`). */
export function signPayload(secret: string, body: string): string {
  return createHmac('sha256', secret).update(body).digest('hex');
}

/**
 * Emite un evento a todos los webhooks activos suscriptos al evento.
 * Eventos: mission.published, participant.confirmed,
 * interaction.created, meeting.started.
 */
export async function emitWebhook(
  event: string,
  payload: Record<string, unknown>
): Promise<WebhookDeliveryResult[]> {
  let webhooks;
  try {
    webhooks = await prisma.webhook.findMany({
      where: { active: true, events: { has: event } }
    });
  } catch {
    return [];
  }

  const body = JSON.stringify({
    event,
    payload,
    timestamp: new Date().toISOString()
  });

  const results = await Promise.allSettled(
    webhooks.map(async (wh) => {
      const signature = signPayload(wh.secret, body);
      const res = await fetch(wh.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CITAC-Signature': `sha256=${signature}`
        },
        body,
        signal: AbortSignal.timeout(5000)
      });
      return {
        webhookId: wh.id,
        ok: res.ok,
        status: res.status
      };
    })
  );

  return results.map((r, i) => {
    if (r.status === 'fulfilled') return r.value;
    return {
      webhookId: webhooks[i].id,
      ok: false,
      error: String(r.reason)
    };
  });
}
