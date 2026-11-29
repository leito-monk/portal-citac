import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/missions/:id/invite', ["POST"]);
 export const POST = r.post;

