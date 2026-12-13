import { revokeCurrentSession } from '@/lib/auth';
import { isSameOrigin, jsonOk } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonOk({ ok: false }, 403);
  await revokeCurrentSession();
  return jsonOk({ ok: true });
}
