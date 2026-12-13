import { registerSchema } from '@celestyria/validation';
import { consentRecords } from '@celestyria/database/schema';
import { createSession, registerUser, setSessionCookie } from '@/lib/auth';
import { db } from '@/lib/db';
import { clientKey, hashIp, isSameOrigin, jsonError, jsonOk, rateLimit } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);

  const limit = await rateLimit(clientKey(request, 'register'), 5, 3600);
  if (!limit.allowed) return jsonError('Troppi tentativi. Riprova più tardi.', 429);

  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError('Controlla i dati inseriti.', 422, { issues: parsed.error.flatten().fieldErrors });
  }

  const created = await registerUser({
    email: parsed.data.email,
    password: parsed.data.password,
    displayName: parsed.data.displayName,
    marketingOptIn: parsed.data.newsletter,
  });

  if (!created.ok) return jsonError('Esiste già un account con questa email.', 409);

  await db.insert(consentRecords).values([
    {
      userId: created.userId,
      kind: 'privacy',
      granted: true,
      policyVersion: '2026-01',
      ipHash: hashIp(request),
      userAgent: request.headers.get('user-agent')?.slice(0, 290) ?? null,
    },
    {
      userId: created.userId,
      kind: 'newsletter',
      granted: Boolean(parsed.data.newsletter),
      policyVersion: '2026-01',
      ipHash: hashIp(request),
      userAgent: request.headers.get('user-agent')?.slice(0, 290) ?? null,
    },
  ]);

  const token = await createSession(created.userId, request.headers.get('user-agent') ?? undefined);
  await setSessionCookie(token);

  return jsonOk({ ok: true }, 201);
}
