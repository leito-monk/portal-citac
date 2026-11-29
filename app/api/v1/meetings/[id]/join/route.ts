import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/meetings/:id/join', ["POST"]);
 export const POST = r.post;

