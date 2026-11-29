import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/admin/users/:id', ["PATCH", "DELETE"]);
 export const PATCH = r.patch;
 export const DELETE = r.delete;

