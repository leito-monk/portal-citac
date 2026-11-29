import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/channels/:id/attachments', ["POST"]);
 export const POST = r.post;

