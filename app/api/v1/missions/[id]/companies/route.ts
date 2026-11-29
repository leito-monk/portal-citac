import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/missions/:id/companies', ["GET"]);
 export const GET = r.get;

