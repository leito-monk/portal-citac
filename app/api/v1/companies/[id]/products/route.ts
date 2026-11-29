import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/companies/:id/products', ["POST"]);
 export const POST = r.post;

