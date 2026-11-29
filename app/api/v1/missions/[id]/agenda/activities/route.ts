import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/missions/:id/agenda/activities', ["POST"]);
 export const POST = r.post;

