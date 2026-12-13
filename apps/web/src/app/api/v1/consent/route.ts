import { consentRecords } from '@celestyria/database/schema';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { hashIp, isSameOrigin, jsonError, jsonOk } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const schema = z.object({
  necessary: z.boolean(),
  statistics: z.boolean(),
  marketing: z.boolean(),
});

/** Records cookie consent choices with policy version and a hashed IP. */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Richiesta non valida.', 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return jsonError('Preferenze non valide.', 422);

  const user = await getSessionUser();
  const rows = [
    { kind: 'cookie_necessari' as const, granted: true },
    { kind: 'cookie_statistiche' as const, granted: parsed.data.statistics },
    { kind: 'cookie_marketing' as const, granted: parsed.data.marketing },
  ];

  for (const row of rows) {
    await db.insert(consentRecords).values({
      userId: user?.id ?? null,
      kind: row.kind,
      granted: row.granted,
      policyVersion: '2026-01',
      ipHash: hashIp(request),
      userAgent: request.headers.get('user-agent')?.slice(0, 290) ?? null,
    });
  }

  return jsonOk({ ok: true });
}
