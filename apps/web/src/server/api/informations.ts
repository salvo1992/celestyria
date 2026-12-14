import { informationRequestSchema } from '@celestyria/validation';
import { getSessionUser } from '@/lib/auth';
import { createProductRequest } from '@/lib/product-requests';
import { checkProductOptions } from '@/lib/product-options';
import { clientKey, isSameOrigin, jsonError, jsonOk, rateLimit } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);

  const limit = await rateLimit(clientKey(request, 'information'), 8, 3600);
  if (!limit.allowed) return jsonError('Troppe richieste. Riprova più tardi.', 429);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError('Richiesta non valida.', 400);
  }

  const parsed = informationRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonError('Controlla i dati della richiesta.', 422, {
      issues: parsed.error.flatten().fieldErrors,
    });
  }
  if (parsed.data.website) return jsonOk({ ok: true }); // honeypot: silently ignore bots

  const check = await checkProductOptions({
    productSlug: parsed.data.productSlug,
    color: parsed.data.color || undefined,
    size: parsed.data.size || undefined,
    fragrance: parsed.data.variant || undefined,
  });
  if (Object.keys(check.issues).length > 0) {
    return jsonError('Controlla le opzioni scelte.', 422, { issues: check.issues });
  }

  const user = await getSessionUser();
  const created = await createProductRequest(
    {
      kind: 'informazioni',
      productSlug: parsed.data.productSlug,
      productName: parsed.data.productName || parsed.data.productSlug,
      variant: parsed.data.variant || undefined,
      color: parsed.data.color || undefined,
      size: parsed.data.size || undefined,
      quantity: 1,
      notes: parsed.data.message,
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail,
      customerPhone: parsed.data.customerPhone || undefined,
      submissionKey: parsed.data.submissionKey,
      locale: parsed.data.locale === 'en' ? 'en' : 'it',
    },
    user,
  );

  return jsonOk({ ok: true, id: created.id, code: created.code, status: created.status }, 201);
}
