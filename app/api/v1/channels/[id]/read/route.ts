import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/channels/:id/read', ["POST"]);
 export const POST = r.post;

