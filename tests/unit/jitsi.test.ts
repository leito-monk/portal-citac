import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildJitsiUrl, getJitsiBaseUrl, isPublicJitsi, usesJitsiJwt } from '@/lib/jitsi';

afterEach(() => {
  vi.unstubAllEnvs();
});

function setEnv(base: string, useJwt = '') {
  vi.stubEnv('JITSI_BASE_URL', base);
  vi.stubEnv('JITSI_USE_JWT', useJwt);
}

describe('URLs de Jitsi', () => {
  it('usa meet.jit.si por defecto, sin docker ni credenciales', () => {
    setEnv('');
    expect(getJitsiBaseUrl()).toBe('https://meet.jit.si');
    expect(isPublicJitsi()).toBe(true);
    expect(buildJitsiUrl('citac-demo-abcd1234')).toBe(
      'https://meet.jit.si/citac-demo-abcd1234'
    );
  });

  it('normaliza la barra final del servidor configurado', () => {
    setEnv('https://meet.citac.ar///');
    expect(getJitsiBaseUrl()).toBe('https://meet.citac.ar');
    expect(isPublicJitsi()).toBe(false);
  });

  it('nunca adjunta el JWT en el servidor público', () => {
    setEnv('https://meet.jit.si', '1');
    expect(usesJitsiJwt()).toBe(false);
    expect(buildJitsiUrl('citac-demo-abcd1234', 'token-local')).toBe(
      'https://meet.jit.si/citac-demo-abcd1234'
    );
  });

  it('adjunta el JWT solo en self-hosted con JITSI_USE_JWT=1', () => {
    setEnv('http://localhost:8000', '1');
    expect(usesJitsiJwt()).toBe(true);
    expect(buildJitsiUrl('citac-demo-abcd1234', 'token/local')).toBe(
      'http://localhost:8000/citac-demo-abcd1234?jwt=token%2Flocal'
    );
  });

  it('self-hosted sin flag tampoco envía el token', () => {
    setEnv('https://meet.citac.ar', '0');
    expect(buildJitsiUrl('citac-demo-abcd1234', 'token-local')).toBe(
      'https://meet.citac.ar/citac-demo-abcd1234'
    );
  });
});
