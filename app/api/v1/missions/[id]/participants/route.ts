import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/missions/:id/participants', ["GET"]);
 export const GET = r.get;

