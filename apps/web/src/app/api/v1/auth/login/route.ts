import { loginSchema } from '@celestyria/validation';
import { createSession, setSessionCookie, verifyPassword } from '@/lib/auth';
import { clientKey, isSameOrigin, jsonError, jsonOk, rateLimit } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);

  const limit = await rateLimit(clientKey(request, 'login'), 10, 900);
  if (!limit.allowed) return jsonError('Troppi tentativi. Riprova tra 15 minuti.', 429);

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Email o password non corretti.', 401);

  const user = await verifyPassword(parsed.data.email, parsed.data.password);
  if (!user) return jsonError('Email o password non corretti.', 401);

  const token = await createSession(user.id, request.headers.get('user-agent') ?? undefined);
  await setSessionCookie(token);

  return jsonOk({ ok: true, displayName: user.displayName });
}
