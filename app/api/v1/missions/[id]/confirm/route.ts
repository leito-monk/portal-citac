import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/missions/:id/confirm', ["POST"]);
 export const POST = r.post;

