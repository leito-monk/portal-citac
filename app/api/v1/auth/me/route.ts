import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/auth/me', ['GET', 'PATCH']);
export const GET = r.get;
export const PATCH = r.patch;

