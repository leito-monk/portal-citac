import { handleRoute } from './registry';

export interface RouteParams {
  [key: string]: string;
}

type RouteHandler = (
  req: Request,
  ctx: { params: RouteParams }
) => Promise<Response>;

/**
 * Devuelve los handlers exportables para un route file de Next.js.
 * Ejemplo:
 *   const r = route('/missions', ['GET', 'POST']);
 *   export const GET = r.get;
 *   export const POST = r.post;
 */
export function route(path: string, methods: string[]): Record<string, RouteHandler> {
  const out: Record<string, RouteHandler> = {};
  for (const m of methods) {
    const key = m.toLowerCase();
    out[key] = (req, { params }) => handleRoute(m, path, req, params || {});
  }
  return out;
}
