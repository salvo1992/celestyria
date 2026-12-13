'use server';

import { revalidatePath } from 'next/cache';
import { desc, eq } from 'drizzle-orm';
import {
  appSettings,
  auditLogs,
  cmsSections,
  collections,
  contactMessages,
  conversations,
  featureFlags,
  messages,
  products,
  quoteItems,
  quoteRequests,
  quoteStatusHistory,
  quotes,
  userRoles,
  users,
} from '@celestyria/database/schema';
import { quoteSchema, statusUpdateSchema } from '@celestyria/validation';
import { QUOTE_STATUS_TRANSITIONS, type QuoteStatus } from '@celestyria/shared-types';
import { getSessionUser, can, type Permission } from '@/lib/auth';
import { db } from '@/lib/db';

async function requirePermission(permission: Permission) {
  const user = await getSessionUser();
  if (!user || !can(user, permission)) throw new Error('FORBIDDEN');
  return user;
}

export async function setQuoteStatus(formData: FormData) {
  const user = await requirePermission('quotes.manage');
  const requestId = String(formData.get('requestId') ?? '');
  const parsed = statusUpdateSchema.safeParse({
    status: formData.get('status'),
    note: formData.get('note') ?? '',
  });
  if (!parsed.success || !requestId) return;

  const rows = await db.select().from(quoteRequests).where(eq(quoteRequests.id, requestId)).limit(1);
  const request = rows[0];
  if (!request) return;

  const from = request.status as QuoteStatus;
  const to = parsed.data.status as QuoteStatus;
  if (from === to || !QUOTE_STATUS_TRANSITIONS[from].includes(to)) return;

  await db.update(quoteRequests).set({ status: to, updatedAt: new Date() }).where(eq(quoteRequests.id, requestId));
  await db.insert(quoteStatusHistory).values({
    quoteRequestId: requestId,
    fromStatus: from,
    toStatus: to,
    note: parsed.data.note || null,
    changedBy: user.id,
  });
  await db.insert(auditLogs).values({
    actorId: user.id,
    action: 'quote_request.status',
    entity: 'quote_requests',
    entityId: requestId,
    payload: { from, to },
  });

  revalidatePath('/admin/richieste');
  revalidatePath(`/admin/richieste/${requestId}`);
  revalidatePath('/account/preventivi');
}

export async function sendAtelierMessage(formData: FormData) {
  const user = await requirePermission('quotes.manage');
  const requestId = String(formData.get('requestId') ?? '');
  const body = String(formData.get('body') ?? '').trim();
  if (!requestId || body.length === 0 || body.length > 4000) return;

  const conversationRows = await db
    .select({ id: conversations.id })
    .from(conversations)
    .where(eq(conversations.quoteRequestId, requestId))
    .limit(1);

  let conversationId = conversationRows[0]?.id;
  if (!conversationId) {
    const [created] = await db
      .insert(conversations)
      .values({ quoteRequestId: requestId, lastMessageAt: new Date() })
      .returning({ id: conversations.id });
    conversationId = created?.id;
  }
  if (!conversationId) return;

  await db.insert(messages).values({
    conversationId,
    author: 'atelier',
    authorUserId: user.id,
    body,
  });
  await db.update(conversations).set({ lastMessageAt: new Date() }).where(eq(conversations.id, conversationId));
  await db.insert(auditLogs).values({
    actorId: user.id,
    action: 'message.atelier.create',
    entity: 'quote_requests',
    entityId: requestId,
  });

  revalidatePath(`/admin/richieste/${requestId}`);
  revalidatePath('/account/preventivi');
}

export async function toggleProductPublished(formData: FormData) {
  const user = await requirePermission('catalogue.manage');
  const productId = String(formData.get('productId') ?? '');
  if (!productId) return;
  const rows = await db.select({ published: products.published }).from(products).where(eq(products.id, productId)).limit(1);
  if (!rows[0]) return;
  await db
    .update(products)
    .set({ published: !rows[0].published, updatedAt: new Date(), publishedAt: new Date() })
    .where(eq(products.id, productId));
  await db.insert(auditLogs).values({
    actorId: user.id,
    action: 'catalogue.publish',
    entity: 'products',
    entityId: productId,
    payload: { published: !rows[0].published },
  });
  revalidatePath('/admin/catalogo');
  revalidatePath('/catalogo');
  revalidatePath('/');
}

export async function toggleCollectionPublished(formData: FormData) {
  const user = await requirePermission('catalogue.manage');
  const collectionId = String(formData.get('collectionId') ?? '');
  if (!collectionId) return;
  const rows = await db
    .select({ published: collections.published })
    .from(collections)
    .where(eq(collections.id, collectionId))
    .limit(1);
  if (!rows[0]) return;
  await db.update(collections).set({ published: !rows[0].published, updatedAt: new Date() }).where(eq(collections.id, collectionId));
  await db.insert(auditLogs).values({
    actorId: user.id,
    action: 'collection.publish',
    entity: 'collections',
    entityId: collectionId,
  });
  revalidatePath('/admin/collezioni');
  revalidatePath('/collezioni');
}

export async function updateProduct(formData: FormData) {
  const user = await requirePermission('catalogue.manage');
  const productId = String(formData.get('productId') ?? '');
  if (!productId) return;
  const text = (key: string) => String(formData.get(key) ?? '').trim();

  await db
    .update(products)
    .set({
      nameIt: text('nameIt').slice(0, 160),
      nameEn: text('nameEn').slice(0, 160),
      shortIt: text('shortIt').slice(0, 400),
      shortEn: text('shortEn').slice(0, 400),
      priceMode: (text('priceMode') as 'nascosto' | 'fascia' | 'indicativo') || 'nascosto',
      isConcept: formData.get('isConcept') === 'on',
      isFeatured: formData.get('isFeatured') === 'on',
      isNew: formData.get('isNew') === 'on',
      customizable: formData.get('customizable') === 'on',
      updatedAt: new Date(),
    })
    .where(eq(products.id, productId));

  await db.insert(auditLogs).values({
    actorId: user.id,
    action: 'catalogue.update',
    entity: 'products',
    entityId: productId,
  });
  revalidatePath('/admin/catalogo');
  revalidatePath('/catalogo');
  const slug = text('slug');
  if (slug) revalidatePath(`/candela/${slug}`);
}

export async function updateCmsSection(formData: FormData) {
  const user = await requirePermission('cms.manage');
  const id = String(formData.get('sectionId') ?? '');
  if (!id) return;
  await db
    .update(cmsSections)
    .set({
      titleIt: String(formData.get('titleIt') ?? '').slice(0, 200),
      titleEn: String(formData.get('titleEn') ?? '').slice(0, 200),
      kickerIt: String(formData.get('kickerIt') ?? '').slice(0, 120),
      kickerEn: String(formData.get('kickerEn') ?? '').slice(0, 120),
      bodyIt: String(formData.get('bodyIt') ?? '').slice(0, 2000),
      bodyEn: String(formData.get('bodyEn') ?? '').slice(0, 2000),
      ctaHref: String(formData.get('ctaHref') ?? '').slice(0, 200),
      visible: formData.get('visible') === 'on',
      updatedAt: new Date(),
    })
    .where(eq(cmsSections.id, id));
  await db.insert(auditLogs).values({
    actorId: user.id,
    action: 'cms.update',
    entity: 'cms_sections',
    entityId: id,
  });
  revalidatePath('/admin/contenuti');
  revalidatePath('/');
}

export async function toggleFlag(formData: FormData) {
  await requirePermission('flags.manage');
  const key = String(formData.get('key') ?? '');
  if (!key) return;
  const rows = await db.select({ enabled: featureFlags.enabled }).from(featureFlags).where(eq(featureFlags.key, key)).limit(1);
  if (!rows[0]) return;
  await db.update(featureFlags).set({ enabled: !rows[0].enabled, updatedAt: new Date() }).where(eq(featureFlags.key, key));
  revalidatePath('/admin/impostazioni');
}

export async function updateSetting(formData: FormData) {
  await requirePermission('flags.manage');
  const key = String(formData.get('key') ?? '');
  const value = String(formData.get('value') ?? '');
  if (!key) return;
  await db.update(appSettings).set({ value, updatedAt: new Date() }).where(eq(appSettings.key, key));
  revalidatePath('/admin/impostazioni');
}

export async function markContactHandled(formData: FormData) {
  await requirePermission('quotes.manage');
  const id = String(formData.get('messageId') ?? '');
  if (!id) return;
  await db.update(contactMessages).set({ handledAt: new Date() }).where(eq(contactMessages.id, id));
  revalidatePath('/admin/messaggi');
}

export async function grantRole(formData: FormData) {
  await requirePermission('users.manage');
  const email = String(formData.get('email') ?? '').toLowerCase().trim();
  const role = String(formData.get('role') ?? '');
  if (!email || !['admin', 'catalogo', 'marketing', 'preventivi'].includes(role)) return;
  const rows = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  if (!user) return;
  await db
    .insert(userRoles)
    .values({ userId: user.id, role: role as 'admin' | 'catalogo' | 'marketing' | 'preventivi' })
    .onConflictDoNothing();
  revalidatePath('/admin/impostazioni');
}

export async function saveQuoteDraft(formData: FormData) {
  const user = await requirePermission('quotes.manage');
  const requestId = String(formData.get('requestId') ?? '');
  const parsed = quoteSchema.safeParse({
    items: JSON.parse(String(formData.get('items') ?? '[]')),
    design3dCents: Number(formData.get('design3d') ?? 0),
    packagingCents: Number(formData.get('packaging') ?? 0),
    shippingCents: Number(formData.get('shipping') ?? 0),
    notes: String(formData.get('notes') ?? ''),
    validityDays: 30,
  });
  if (!parsed.success || !requestId) return;

  const subtotal = parsed.data.items.reduce((sum, item) => sum + item.quantity * item.unitPriceCents, 0);
  const total = subtotal + parsed.data.design3dCents + parsed.data.packagingCents + parsed.data.shippingCents;

  // Quotes are immutable: each save creates a new version row (chapter 10).
  const existing = await db
    .select({ version: quotes.version })
    .from(quotes)
    .where(eq(quotes.quoteRequestId, requestId))
    .orderBy(desc(quotes.version))
    .limit(1);
  const version = (existing[0]?.version ?? 0) + 1;

  const [created] = await db
    .insert(quotes)
    .values({
      quoteRequestId: requestId,
      version,
      subtotalCents: subtotal,
      design3dCents: parsed.data.design3dCents,
      packagingCents: parsed.data.packagingCents,
      shippingCents: parsed.data.shippingCents,
      totalCents: total,
      vatNote: parsed.data.vatNote || null,
      notes: parsed.data.notes || null,
      validUntil: new Date(Date.now() + parsed.data.validityDays * 86_400_000),
      createdBy: user.id,
    })
    .returning({ id: quotes.id });

  if (created) {
    await db.insert(quoteItems).values(
      parsed.data.items.map((item, index) => ({
        quoteId: created.id,
        description: item.description,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        position: index,
      })),
    );
  }

  await db.insert(auditLogs).values({
    actorId: user.id,
    action: 'quote.create',
    entity: 'quotes',
    entityId: requestId,
    payload: { totalCents: total, version },
  });

  revalidatePath(`/admin/richieste/${requestId}`);
  revalidatePath('/account/preventivi');
}
