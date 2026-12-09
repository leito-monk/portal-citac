import { SignJWT, jwtVerify } from 'jose';

/**
 * Firma y verifica JWTs (HS256) con AUTH_SECRET.
 * Se usa para: tokens de API (access/refresh), tokens de join de reuniones
 * y para decodificar la cookie de sesión de NextAuth sin depender de next/headers.
 */
function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET || 'dev-secret-change-me-in-production';
  return new TextEncoder().encode(secret);
}

export interface TokenPayload {
  sub?: string;
  email?: string | null;
  role?: string;
  type?: 'access' | 'refresh' | 'join';
  [key: string]: unknown;
}

export async function signToken(
  payload: TokenPayload,
  ttlSeconds: number
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(getSecret());
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload as unknown as TokenPayload;
  } catch {
    return null;
  }
}
