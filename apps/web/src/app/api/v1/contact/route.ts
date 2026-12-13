import { auditLogs, consentRecords, contactMessages } from '@celestyria/database/schema';
import { contactSchema } from '@celestyria/validation';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { clientKey, hashIp, isSameOrigin, jsonError, jsonOk, rateLimit } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);

  const limit = await rateLimit(clientKey(request, 'contact'), 6, 3600);
  if (!limit.allowed) return jsonError('Troppi messaggi. Riprova più tardi.', 429);

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError('Controlla i dati inseriti.', 422, { issues: parsed.error.flatten().fieldErrors });
  }
  if (parsed.data.website) return jsonOk({ ok: true }); // honeypot: silently ignore bots

  const user = await getSessionUser();
  const [row] = await db
    .insert(contactMessages)
    .values({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      subject: parsed.data.subject,
      message: parsed.data.message,
      locale: 'it',
    })
    .returning({ id: contactMessages.id });

  await db.insert(consentRecords).values({
    userId: user?.id ?? null,
    kind: 'privacy',
    granted: true,
    policyVersion: '2026-01',
    ipHash: hashIp(request),
    userAgent: request.headers.get('user-agent')?.slice(0, 290) ?? null,
  });

  await db.insert(auditLogs).values({
    actorId: user?.id ?? null,
    action: 'contact.message',
    entity: 'contact_messages',
    entityId: row?.id ?? null,
    ipHash: hashIp(request),
  });

  return jsonOk({ ok: true });
}
