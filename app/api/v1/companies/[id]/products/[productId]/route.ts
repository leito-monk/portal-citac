import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/companies/:id/products/:productId', ["PATCH", "DELETE"]);
 export const PATCH = r.patch;
 export const DELETE = r.delete;

