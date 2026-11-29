import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/admin/metrics', ["GET"]);
 export const GET = r.get;

