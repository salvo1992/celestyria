import { z } from 'zod';
import { emailSchema } from '@celestyria/validation';
import { getSessionUser } from '@/lib/auth';
import { checkProductOptions } from '@/lib/product-options';
import { createProductRequest, type WishlistItemInput } from '@/lib/product-requests';
import { clientKey, isSameOrigin, jsonError, jsonOk, rateLimit } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Cumulative request from the Wish List: one request, several creations.
 * The list is not a cart: no price, no total, no checkout.
 */
const schema = z.object({
  items: z
    .array(
      z.object({
        slug: z.string().trim().min(1).max(120),
        name: z.string().trim().min(1).max(160),
        quantity: z.number().int().min(1).max(500),
        variant: z.string().trim().max(80).optional().or(z.literal('')),
        note: z.string().trim().max(400).optional().or(z.literal('')),
      }),
    )
    .min(1, 'Scegli almeno una creazione.')
    .max(24),
  customerName: z.string().trim().min(2, 'Inserisci il nome.').max(80),
  customerEmail: emailSchema,
  customerPhone: z.string().trim().max(40).optional().or(z.literal('')),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
  privacy: z.literal(true, { errorMap: () => ({ message: 'Accetta la privacy policy.' }) }),
  locale: z.enum(['it', 'en']).optional().default('it'),
  submissionKey: z.string().uuid(),
  /** Present only for a gift composition: packaging, ribbon, dedication. */
  gift: z
    .object({
      title: z.string().trim().max(80).optional(),
      packaging: z.string().trim().max(120).optional(),
      ribbon: z.string().trim().max(120).optional(),
      dedication: z.string().trim().max(220).optional(),
      occasion: z.string().trim().max(80).optional(),
      budget: z.string().trim().max(60).optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);

  const limit = await rateLimit(clientKey(request, 'wishlist'), 6, 3600);
  if (!limit.allowed) return jsonError('Troppe richieste. Riprova più tardi.', 429);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonError('Richiesta non valida.', 400);
  }

  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    return jsonError('Controlla i dati della richiesta.', 422, { issues: parsed.error.flatten().fieldErrors });
  }

  const items: WishlistItemInput[] = [];
  for (const item of parsed.data.items) {
    const check = await checkProductOptions({ productSlug: item.slug, fragrance: item.variant || undefined });
    if (!check.product) continue; // unpublished or unknown: never sent to the atelier
    // An option the catalogue does not offer is dropped, not invented.
    const variant = check.issues.fragrance ? '' : item.variant || '';
    items.push({ slug: item.slug, name: item.name, quantity: item.quantity, variant, note: item.note || undefined });
  }
  if (items.length === 0) {
    return jsonError('Le creazioni scelte non sono più disponibili.', 422);
  }

  const total = items.reduce((sum, item) => sum + item.quantity, 0);
  const user = await getSessionUser();
  const created = await createProductRequest(
    {
      kind: 'lista',
      productSlug: parsed.data.gift ? 'composizione-regalo' : 'lista-delle-meraviglie',
      productName: parsed.data.gift ? parsed.data.gift.title ?? 'Composizione regalo' : `${items.length} creazioni`,
      gift: parsed.data.gift,
      items,
      quantity: Math.min(500, Math.max(1, total)),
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
