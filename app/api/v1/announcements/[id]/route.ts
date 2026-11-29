import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/announcements/:id', ["GET", "DELETE"]);
 export const GET = r.get;
 export const DELETE = r.delete;

