import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { favorites, products } from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { isSameOrigin, jsonError, jsonOk } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bodySchema = z.object({ productId: z.string().uuid() });

export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonOk({ items: [], authenticated: false });
  const rows = await db
    .select({ productId: favorites.productId, slug: products.slug })
    .from(favorites)
    .innerJoin(products, eq(favorites.productId, products.id))
    .where(eq(favorites.userId, user.id));
  return jsonOk({ items: rows, authenticated: true });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);
  const user = await getSessionUser();
  if (!user) return jsonOk({ ok: false, authenticated: false });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Prodotto non valido.', 422);

  const exists = await db.select({ id: products.id }).from(products).where(eq(products.id, parsed.data.productId)).limit(1);
  if (exists.length === 0) return jsonError('Prodotto inesistente.', 404);

  await db
    .insert(favorites)
    .values({ userId: user.id, productId: parsed.data.productId })
    .onConflictDoNothing();
  return jsonOk({ ok: true, authenticated: true });
}

export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return jsonError('Origin non consentita.', 403);
  const user = await getSessionUser();
  if (!user) return jsonOk({ ok: false, authenticated: false });
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError('Prodotto non valido.', 422);
  await db
    .delete(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.productId, parsed.data.productId)));
  return jsonOk({ ok: true, authenticated: true });
}
