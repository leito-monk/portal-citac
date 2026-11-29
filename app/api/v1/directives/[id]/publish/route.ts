import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/directives/:id/publish', ["POST"]);
 export const POST = r.post;

