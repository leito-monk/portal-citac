'use client';

import { useLocale } from 'next-intl';

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    message_zh?: string;
    details?: unknown;
  };
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
  query?: Record<string, string | number | undefined>;
}

/**
 * Cliente REST para componentes cliente. Usa la cookie de sesión de NextAuth
 * (credenciales `same-origin` por defecto).
 */
export async function api<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', body, formData, query } = options;

  const url = new URL(path, window.location.origin);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
    }
  }

  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(url.toString(), {
    method,
    headers,
    body: formData ? formData : body !== undefined ? JSON.stringify(body) : undefined
  });

  if (!res.ok) {
    let parsed: ApiErrorBody | null = null;
    try {
      parsed = (await res.json()) as ApiErrorBody;
    } catch {
      parsed = null;
    }
    const locale = typeof window !== 'undefined' ? window.localStorage.getItem('citac_locale') : null;
    const message =
      (locale === 'zh-CN' && parsed?.error.message_zh) ||
      parsed?.error.message ||
      res.statusText;
    throw new ApiClientError(res.status, parsed?.error.code || 'error', message, parsed?.error.details);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/**
 * Resuelve el campo bilingüe según el locale actual.
 * `zh-CN` usa el campo `*Zh` si no está vacío; si no, cae al campo ES.
 */
export function useBilingual() {
  const locale = useLocale();
  return (es: string | null | undefined, zh: string | null | undefined, field = 'title') => {
    if (locale === 'zh-CN' && zh) return zh;
    return es || (locale === 'zh-CN' ? zh || '' : '');
  };
}
