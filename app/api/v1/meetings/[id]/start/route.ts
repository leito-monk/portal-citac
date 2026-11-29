import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/meetings/:id/start', ["POST"]);
 export const POST = r.post;

