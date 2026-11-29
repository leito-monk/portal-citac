/**
 * Construcción centralizada de URLs de Jitsi.
 *
 * Por defecto se usa `https://meet.jit.si`: no requiere docker ni
 * credenciales, pero cualquier persona con el enlace puede entrar a la sala.
 * El JWT que genera el portal solo se adjunta cuando `JITSI_USE_JWT=1` y el
 * destino no es el servidor público (que no reconoce ese token).
 */

const DEFAULT_BASE_URL = 'https://meet.jit.si';

/** Base URL del servidor Jitsi, sin barra final. */
export function getJitsiBaseUrl(): string {
  const value = process.env.JITSI_BASE_URL?.trim() || DEFAULT_BASE_URL;
  return value.replace(/\/+$/, '');
}

/** True cuando se usa el servidor público administrado por Jitsi. */
export function isPublicJitsi(): boolean {
  try {
    return new URL(getJitsiBaseUrl()).hostname === 'meet.jit.si';
  } catch {
    return false;
  }
}

/** El JWT interno solo aplica a instancias self-hosted configuradas para él. */
export function usesJitsiJwt(): boolean {
  return process.env.JITSI_USE_JWT === '1' && !isPublicJitsi();
}

/** URL para entrar a una sala. El token se omite en Jitsi público. */
export function buildJitsiUrl(room: string, token?: string): string {
  const url = `${getJitsiBaseUrl()}/${encodeURIComponent(room)}`;
  if (!token || !usesJitsiJwt()) return url;
  return `${url}?jwt=${encodeURIComponent(token)}`;
}
