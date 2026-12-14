import { bookingRequestSchema } from '@celestyria/validation';
import { getSessionUser } from '@/lib/auth';
import { createProductRequest } from '@/lib/product-requests';
import { checkProductOptions } from '@/lib/product-options';
import { clientKey, isSameOrigin, jsonError, jsonOk, rateLimit } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);

  const limit = await rateLimit(clientKey(request, 'booking'), 6, 3600);
  if (!limit.allowed) {
    return jsonError('Hai inviato troppe richieste. Riprova più tardi o scrivici via email.', 429);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError('Richiesta non valida.', 400);
  }

  const parsed = bookingRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return jsonError('Controlla i dati della prenotazione.', 422, {
      issues: parsed.error.flatten().fieldErrors,
    });
  }

  // The date must not be in the past.
  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  if (parsed.data.desiredDate < todayIso) {
    return jsonError('Scegli una data futura.', 422, {
      issues: { desiredDate: ['Scegli una data futura.'] },
    });
  }

  // The catalogue decides: the URL is only a suggestion.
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
      kind: 'prenotazione',
      productSlug: parsed.data.productSlug,
      productName: parsed.data.productName || parsed.data.productSlug,
      variant: parsed.data.variant || undefined,
      color: parsed.data.color || undefined,
      size: parsed.data.size || undefined,
      quantity: parsed.data.quantity,
      packaging: parsed.data.packaging || undefined,
      desiredDate: parsed.data.desiredDate,
      notes: parsed.data.notes || undefined,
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
