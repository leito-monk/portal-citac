import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/meetings/:id/recording', ["POST"]);
 export const POST = r.post;

