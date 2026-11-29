import { beforeEach, describe, expect, it } from 'vitest';
import { signToken, verifyToken } from '@/lib/jwt';
import { createJoinToken, verifyJoinToken } from '@/lib/meeting-token';
import { clearRateLimits, rateLimit } from '@/lib/rate-limit';

describe('jwt', () => {
  it('firma y verifica un token', async () => {
    const token = await signToken(
      { type: 'access', sub: 'u1', email: 'a@b.com', role: 'admin' },
      3600
    );
    const payload = await verifyToken(token);
    expect(payload).not.toBeNull();
    expect(payload?.type).toBe('access');
    expect(payload?.sub).toBe('u1');
    expect(payload?.email).toBe('a@b.com');
    expect(payload?.role).toBe('admin');
  });

  it('rechaza tokens inválidos o caducados', async () => {
    expect(await verifyToken('no-es-un-jwt')).toBeNull();
    const expired = await signToken({ type: 'access', sub: 'u1' }, -10);
    expect(await verifyToken(expired)).toBeNull();
  });

  it('rechaza tokens firmados con otro secreto', async () => {
    const { SignJWT } = await import('jose');
    const foreign = await new SignJWT({ type: 'access', sub: 'u1' })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime(Math.floor(Date.now() / 1000) + 3600)
      .sign(new TextEncoder().encode('otro-secreto'));
    expect(await verifyToken(foreign)).toBeNull();
  });
});

describe('meeting-token', () => {
  it('crea y verifica un token de join', async () => {
    const token = await createJoinToken('m1', 'u1', 'citac-room');
    const payload = await verifyJoinToken(token);
    expect(payload).toEqual({ meetingId: 'm1', userId: 'u1', room: 'citac-room' });
  });

  it('rechaza tokens que no sean de join', async () => {
    const access = await signToken({ type: 'access', sub: 'u1' }, 3600);
    expect(await verifyJoinToken(access)).toBeNull();
    expect(await verifyJoinToken('basura')).toBeNull();
  });
});

describe('rate-limit', () => {
  beforeEach(() => clearRateLimits());

  it('permite hasta el límite y luego bloquea', () => {
    for (let i = 0; i < 5; i++) {
      expect(rateLimit('k', 5).allowed).toBe(true);
    }
    const blocked = rateLimit('k', 5);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);
  });

  it('buckets independientes no interfieren', () => {
    rateLimit('a', 1);
    expect(rateLimit('b', 1).allowed).toBe(true);
  });

  it('clearRateLimits reinicia los contadores', () => {
    rateLimit('k', 1);
    expect(rateLimit('k', 1).allowed).toBe(false);
    clearRateLimits();
    expect(rateLimit('k', 1).allowed).toBe(true);
  });
});
