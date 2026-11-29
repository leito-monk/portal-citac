import { route } from '@/lib/api/next';

export const dynamic = 'force-dynamic';

const r = route('/auth/onboarding', ["POST"]);
 export const POST = r.post;

