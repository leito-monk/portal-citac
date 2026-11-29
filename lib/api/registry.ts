import { authHandlers } from './handlers/auth';
import { missionHandlers } from './handlers/missions';
import { agendaHandlers } from './handlers/agenda';
import { companyHandlers } from './handlers/companies';
import { contactHandlers } from './handlers/contacts';
import { directiveHandlers } from './handlers/directives';
import { announcementHandlers } from './handlers/announcements';
import { meetingHandlers } from './handlers/meetings';
import { chatHandlers } from './handlers/chat';
import { adminHandlers } from './handlers/admin';
import { webhookHandlers } from './handlers/webhooks';
import { Errors, errorResponse } from './errors';
import type { Handler } from './helpers';

export interface RouteDef {
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  /** Ruta relativa a /api/v1, con params `:name` (compatible con Express). */
  path: string;
  handler: Handler;
}

/**
 * Tabla de rutas de la API v1 (spec 14.2–14.12).
 * Es la única fuente de verdad: la usan tanto los route handlers de Next.js
 * como la app Express de los tests de integración.
 */
export const routes: RouteDef[] = [
  // 14.2 auth
  { method: 'GET', path: '/auth/me', handler: authHandlers.me },
  { method: 'PATCH', path: '/auth/me', handler: authHandlers.updateProfile },
  { method: 'POST', path: '/auth/onboarding', handler: authHandlers.onboarding },
  { method: 'POST', path: '/auth/refresh', handler: authHandlers.refresh },
  { method: 'POST', path: '/auth/token', handler: authHandlers.token },

  // 14.3 missions
  { method: 'GET', path: '/missions', handler: missionHandlers.list },
  { method: 'POST', path: '/missions', handler: missionHandlers.create },
  { method: 'GET', path: '/missions/:id', handler: missionHandlers.get },
  { method: 'PATCH', path: '/missions/:id', handler: missionHandlers.update },
  { method: 'POST', path: '/missions/:id/publish', handler: missionHandlers.publish },
  { method: 'POST', path: '/missions/:id/invite', handler: missionHandlers.invite },
  { method: 'POST', path: '/missions/:id/confirm', handler: missionHandlers.confirm },
  { method: 'GET', path: '/missions/:id/participants', handler: missionHandlers.listParticipants },
  { method: 'GET', path: '/missions/:id/companies', handler: missionHandlers.listCompanies },

  // 14.4 agenda
  { method: 'GET', path: '/missions/:id/agenda', handler: agendaHandlers.getAgenda },
  { method: 'POST', path: '/missions/:id/agenda/days', handler: agendaHandlers.createDay },
  { method: 'PATCH', path: '/missions/:id/agenda/days/:dayId', handler: agendaHandlers.updateDay },
  { method: 'DELETE', path: '/missions/:id/agenda/days/:dayId', handler: agendaHandlers.deleteDay },
  { method: 'POST', path: '/missions/:id/agenda/activities', handler: agendaHandlers.createActivity },
  { method: 'PATCH', path: '/missions/:id/agenda/activities/:activityId', handler: agendaHandlers.updateActivity },
  { method: 'DELETE', path: '/missions/:id/agenda/activities/:activityId', handler: agendaHandlers.deleteActivity },

  // 14.5 companies & products
  { method: 'GET', path: '/companies', handler: companyHandlers.list },
  { method: 'POST', path: '/companies', handler: companyHandlers.create },
  { method: 'GET', path: '/companies/:id', handler: companyHandlers.get },
  { method: 'PATCH', path: '/companies/:id', handler: companyHandlers.update },
  { method: 'POST', path: '/companies/:id/products', handler: companyHandlers.createProduct },
  { method: 'PATCH', path: '/companies/:id/products/:productId', handler: companyHandlers.updateProduct },
  { method: 'DELETE', path: '/companies/:id/products/:productId', handler: companyHandlers.deleteProduct },

  // 14.6 contacts / interactions
  { method: 'GET', path: '/contacts', handler: contactHandlers.list },
  { method: 'POST', path: '/contacts', handler: contactHandlers.create },
  { method: 'GET', path: '/contacts/:id', handler: contactHandlers.get },
  { method: 'PATCH', path: '/contacts/:id', handler: contactHandlers.update },
  { method: 'DELETE', path: '/contacts/:id', handler: contactHandlers.remove },

  // 14.7 directives
  { method: 'GET', path: '/directives', handler: directiveHandlers.list },
  { method: 'POST', path: '/directives', handler: directiveHandlers.create },
  { method: 'GET', path: '/directives/:id', handler: directiveHandlers.get },
  { method: 'PATCH', path: '/directives/:id', handler: directiveHandlers.update },
  { method: 'POST', path: '/directives/:id/publish', handler: directiveHandlers.publish },
  { method: 'DELETE', path: '/directives/:id', handler: directiveHandlers.remove },

  // 14.8 announcements
  { method: 'GET', path: '/announcements', handler: announcementHandlers.list },
  { method: 'POST', path: '/announcements', handler: announcementHandlers.create },
  { method: 'GET', path: '/announcements/:id', handler: announcementHandlers.get },
  { method: 'PATCH', path: '/announcements/:id', handler: announcementHandlers.update },
  { method: 'DELETE', path: '/announcements/:id', handler: announcementHandlers.remove },

  // 14.9 meetings
  { method: 'GET', path: '/meetings', handler: meetingHandlers.list },
  { method: 'POST', path: '/meetings', handler: meetingHandlers.create },
  { method: 'GET', path: '/meetings/:id', handler: meetingHandlers.get },
  { method: 'PATCH', path: '/meetings/:id', handler: meetingHandlers.update },
  { method: 'DELETE', path: '/meetings/:id', handler: meetingHandlers.remove },
  { method: 'POST', path: '/meetings/:id/participants', handler: meetingHandlers.addParticipant },
  { method: 'POST', path: '/meetings/:id/join', handler: meetingHandlers.join },
  { method: 'POST', path: '/meetings/:id/recording', handler: meetingHandlers.setRecording },
  { method: 'POST', path: '/meetings/:id/start', handler: meetingHandlers.start },

  // 14.10 chat
  { method: 'GET', path: '/missions/:id/channels', handler: chatHandlers.listChannels },
  { method: 'POST', path: '/missions/:id/channels', handler: chatHandlers.createChannel },
  { method: 'GET', path: '/channels/:id/messages', handler: chatHandlers.listMessages },
  { method: 'POST', path: '/channels/:id/messages', handler: chatHandlers.sendMessage },
  { method: 'PATCH', path: '/messages/:id', handler: chatHandlers.editMessage },
  { method: 'DELETE', path: '/messages/:id', handler: chatHandlers.deleteMessage },
  { method: 'POST', path: '/messages/:id/reactions', handler: chatHandlers.reactMessage },
  { method: 'POST', path: '/channels/:id/read', handler: chatHandlers.markRead },
  { method: 'POST', path: '/channels/:id/attachments', handler: chatHandlers.uploadAttachment },

  // 14.11 admin
  { method: 'GET', path: '/admin/metrics', handler: adminHandlers.metrics },
  { method: 'GET', path: '/admin/users', handler: adminHandlers.listUsers },
  { method: 'PATCH', path: '/admin/users/:id', handler: adminHandlers.updateUser },
  { method: 'DELETE', path: '/admin/users/:id', handler: adminHandlers.removeUser },

  // 14.12 webhooks
  { method: 'GET', path: '/webhooks', handler: webhookHandlers.list },
  { method: 'POST', path: '/webhooks', handler: webhookHandlers.create },
  { method: 'GET', path: '/webhooks/:id', handler: webhookHandlers.get },
  { method: 'PATCH', path: '/webhooks/:id', handler: webhookHandlers.update },
  { method: 'DELETE', path: '/webhooks/:id', handler: webhookHandlers.remove }
];

/**
 * Resuelve una ruta (method + pathname relativo a /api/v1) contra la tabla.
 * Devuelve el handler y los params extraídos, o null si no coincide.
 */
export function matchRoute(
  method: string,
  pathname: string
): { handler: Handler; params: Record<string, string> } | null {
  const m = method.toUpperCase();
  for (const route of routes) {
    if (route.method !== m) continue;
    const keys = route.path.match(/:[^/]+/g) || [];
    const pattern = new RegExp(
      '^' + route.path.replace(/:[^/]+/g, '([^/]+)') + '$'
    );
    const match = pattern.exec(pathname);
    if (match) {
      const params: Record<string, string> = {};
      keys.forEach((k, i) => {
        params[k.slice(1)] = decodeURIComponent(match[i + 1]);
      });
      return { handler: route.handler, params };
    }
  }
  return null;
}

/**
 * Invoca un handler por su ruta exacta (usado por los route files de Next.js).
 */
export async function handleRoute(
  method: string,
  path: string,
  req: Request,
  params: Record<string, string> = {}
): Promise<Response> {
  const route = routes.find((r) => r.method === method.toUpperCase() && r.path === path);
  if (!route) {
    return errorResponse(Errors.notFound('Route'));
  }
  return route.handler(req, { user: null, params });
}
