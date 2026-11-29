import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/channels/:id/messages', ["GET", "POST"]);
 export const GET = r.get;
 export const POST = r.post;

