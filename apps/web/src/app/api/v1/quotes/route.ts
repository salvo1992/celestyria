import { and, eq, inArray } from 'drizzle-orm';
import { projectAttachments } from '@celestyria/database/schema';
import { quoteRequestSchema } from '@celestyria/validation';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { clientKey, isSameOrigin, jsonError, jsonOk, rateLimit } from '@/lib/security';
import { createQuoteRequest } from '@/lib/quotes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);

  const limit = await rateLimit(clientKey(request, 'quote'), 6, 3600);
  if (!limit.allowed) {
    return jsonError('Hai inviato troppe richieste. Riprova più tardi o scrivici via email.', 429);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError('Richiesta non valida.', 400);
  }

  const parsed = quoteRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonError('Controlla i dati della richiesta.', 422, { issues: parsed.error.flatten().fieldErrors });
  }

  const user = await getSessionUser();

  // Attachments belong to the signed-in account only: no cross-user linking.
  if (parsed.data.attachmentIds.length > 0) {
    if (!user) return jsonError('Gli allegati richiedono un account.', 401);
    const owned = await db
      .select({ id: projectAttachments.id })
      .from(projectAttachments)
      .where(and(inArray(projectAttachments.id, parsed.data.attachmentIds), eq(projectAttachments.userId, user.id)));
    const ownedIds = new Set(owned.map((row) => row.id));
    const forged = parsed.data.attachmentIds.filter((id) => !ownedIds.has(id));
    if (forged.length > 0) return jsonError('Allegato non valido.', 403);
  }

  const created = await createQuoteRequest(parsed.data, user, {
    locale: 'it',
    sourcePage: 'crea-la-tua-candela',
  });

  return jsonOk({ ok: true, id: created.id, code: created.code, status: created.status }, 201);
}
