import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/missions/:id/agenda/days/:dayId', ["PATCH", "DELETE"]);
 export const PATCH = r.patch;
 export const DELETE = r.delete;

