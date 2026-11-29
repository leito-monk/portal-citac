import { signToken, verifyToken } from '@/lib/jwt';

export interface JoinTokenPayload {
  meetingId: string;
  userId: string;
  room: string;
}

/**
 * Token temporal (5 min por defecto) para unirse a una sala Jitsi.
 * El backend de `/meetings/:id/join` lo genera y lo adjunta a la URL.
 */
export async function createJoinToken(
  meetingId: string,
  userId: string,
  room: string,
  ttlSeconds = 300
): Promise<string> {
  return signToken(
    { type: 'join', sub: userId, meetingId, room },
    ttlSeconds
  );
}

export async function verifyJoinToken(
  token: string
): Promise<JoinTokenPayload | null> {
  const payload = await verifyToken(token);
  if (!payload || payload.type !== 'join') return null;
  if (!payload.meetingId || !payload.room || !payload.sub) return null;
  return {
    meetingId: String(payload.meetingId),
    userId: String(payload.sub),
    room: String(payload.room)
  };
}
