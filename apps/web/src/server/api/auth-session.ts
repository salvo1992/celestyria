import { getSessionUser } from '@/lib/auth';
import { jsonOk } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  return jsonOk({
    user: user ? { id: user.id, displayName: user.displayName, email: user.email, roles: user.roles } : null,
  });
}
