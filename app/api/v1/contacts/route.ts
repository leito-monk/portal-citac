import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/contacts', ["GET", "POST"]);
 export const GET = r.get;
 export const POST = r.post;

