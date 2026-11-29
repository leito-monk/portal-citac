import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/meetings/:id/participants', ["POST"]);
 export const POST = r.post;

