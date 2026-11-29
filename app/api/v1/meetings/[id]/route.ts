import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/meetings/:id', ["GET", "PATCH", "DELETE"]);
 export const GET = r.get;
 export const PATCH = r.patch;
 export const DELETE = r.delete;

