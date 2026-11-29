/**
 * App Express para los tests de integración.
 *
 * Monta exactamente los mismos handlers que la API de Next.js (lib/api/registry.ts),
 * haciendo un puente entre Express y la API Web Standard (Request/Response).
 * Así los tests de integración ejercitan el mismo código que la app real.
 */
import express from 'express';
import { routes, type RouteDef } from './lib/api/registry';
import { errorResponse } from './lib/api/errors';

/** Convierte una petición Express (body crudo) en un Request Web Standard. */
async function toWebRequest(req: express.Request): Promise<Request> {
  const base = `http://${req.headers.host || 'localhost'}`;
  const url = new URL(req.originalUrl, base);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (k === 'content-length' || k === 'transfer-encoding') continue;
    if (Array.isArray(v)) v.forEach((x) => headers.append(k, x));
    else if (v != null) headers.set(k, v);
  }

  const init: RequestInit = { method: req.method, headers };
  const hasBody = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  if (hasBody && req.body != null) {
    const raw = req.body;
    if (Buffer.isBuffer(raw)) {
      init.body = new Uint8Array(raw);
    } else if (typeof raw === 'string') {
      init.body = raw;
    } else if (raw instanceof Uint8Array) {
      init.body = raw;
    } else {
      // express.json() ya lo parseó: re-serializamos
      init.body = JSON.stringify(raw);
      if (!headers.has('content-type')) headers.set('content-type', 'application/json');
    }
  }

  return new Request(url.toString(), init);
}

/** Convierte una Response Web Standard en respuesta Express. */
async function sendWebResponse(res: express.Response, webRes: Response): Promise<void> {
  for (const [k, v] of webRes.headers.entries()) {
    res.setHeader(k, v);
  }
  const buf = Buffer.from(await webRes.arrayBuffer());
  res.status(webRes.status).send(buf);
}

function makeExpressHandler(route: RouteDef) {
  return async (req: express.Request, res: express.Response) => {
    try {
      const webReq = await toWebRequest(req);
      const webRes = await route.handler(webReq, { user: null, params: req.params });
      await sendWebResponse(res, webRes);
    } catch (err) {
      const webRes = errorResponse(err);
      await sendWebResponse(res, webRes);
    }
  };
}

export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');

  // Body crudo para todos los verbos con body: el Request Web Standard
  // parsea JSON y multipart por sí mismo (req.json() / req.formData()).
  app.use(express.raw({ type: () => true, limit: '30mb' }));

  for (const route of routes) {
    const path = '/api/v1' + route.path;
    const fn = makeExpressHandler(route);
    const method = route.method.toLowerCase() as 'get' | 'post' | 'patch' | 'put' | 'delete';
    app[method](path, fn);
  }

  // 404 para rutas desconocidas
  app.use((req, res) => {
    const webRes = errorResponse(
      Object.assign(new Error('Not found'), {
        code: 'NOT_FOUND',
        messageZh: '未找到。',
        status: 404
      })
    );
    void sendWebResponse(res, webRes);
  });

  return app;
}

export const app = createApp();
