import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/companies/:id', ["GET", "PATCH"]);
 export const GET = r.get;
 export const PATCH = r.patch;

