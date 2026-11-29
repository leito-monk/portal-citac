import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/auth/token', ["POST"]);
 export const POST = r.post;
