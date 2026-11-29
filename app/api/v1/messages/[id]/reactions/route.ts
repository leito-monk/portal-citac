import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/messages/:id/reactions', ["POST"]);
 export const POST = r.post;

