import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/auth/me', ["GET"]);
 export const GET = r.get;

