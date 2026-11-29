import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/missions/:id/agenda/activities/:activityId', ["PATCH", "DELETE"]);
 export const PATCH = r.patch;
 export const DELETE = r.delete;

