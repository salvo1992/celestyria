import crypto from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { newsletterSubscriptions, consentRecords, auditLogs } from '@celestyria/database/schema';
import { newsletterSchema } from '@celestyria/validation';
import { db } from '@/lib/db';
import { clientKey, hashIp, isSameOrigin, jsonError, jsonOk, rateLimit } from '@/lib/security';
import { getSessionUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);

  const limit = await rateLimit(clientKey(request, 'newsletter'), 8, 3600);
  if (!limit.allowed) return jsonError('Troppe richieste. Riprova più tardi.', 429);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Richiesta non valida.', 400);
  }

  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Controlla i dati inseriti.', 422, { issues: parsed.error.flatten().fieldErrors });
  }

  const user = await getSessionUser();
  const existing = await db
    .select({ id: newsletterSubscriptions.id, unsubscribedAt: newsletterSubscriptions.unsubscribedAt })
    .from(newsletterSubscriptions)
    .where(eq(newsletterSubscriptions.email, parsed.data.email))
    .limit(1);

  if (existing[0] && !existing[0].unsubscribedAt) {
    return jsonOk({ ok: true, already: true });
  }

  if (existing[0]) {
    await db
      .update(newsletterSubscriptions)
      .set({ unsubscribedAt: null, confirmedAt: new Date() })
      .where(eq(newsletterSubscriptions.id, existing[0].id));
  } else {
    await db.insert(newsletterSubscriptions).values({
      email: parsed.data.email,
      source: parsed.data.source ?? 'site',
      consentTextHash: crypto
        .createHash('sha256')
        .update('CELESTYRIA newsletter consent v2026-01 — explicit opt-in')
        .digest('hex'),
    });
  }

  await db.insert(consentRecords).values({
    userId: user?.id ?? null,
    kind: 'newsletter',
    granted: true,
    policyVersion: '2026-01',
    ipHash: hashIp(request),
    userAgent: request.headers.get('user-agent')?.slice(0, 290) ?? null,
  });

  await db.insert(auditLogs).values({
    actorId: user?.id ?? null,
    action: 'newsletter.subscribe',
    entity: 'newsletter_subscriptions',
    entityId: parsed.data.email,
    payload: { source: parsed.data.source ?? 'site' },
    ipHash: hashIp(request),
  });

  return jsonOk({ ok: true });
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);
  const email = new URL(request.url).searchParams.get('email')?.toLowerCase();
  if (!email) return jsonError('Email mancante.', 400);
  await db
    .update(newsletterSubscriptions)
    .set({ unsubscribedAt: new Date() })
    .where(and(eq(newsletterSubscriptions.email, email), isNull(newsletterSubscriptions.unsubscribedAt)));
  return jsonOk({ ok: true });
}
