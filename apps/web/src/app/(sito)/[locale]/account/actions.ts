'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import {
  accountDeletionRequests,
  auditLogs,
  conversations,
  messages,
  notifications,
  profiles,
  quoteRequests,
  users,
} from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { getSessionUser, revokeCurrentSession } from '@/lib/auth';

async function requireUserOrThrow() {
  const user = await getSessionUser();
  if (!user) throw new Error('UNAUTHENTICATED');
  return user;
}

/** Customer sends a message inside the conversation of one of their requests. */
export async function sendCustomerMessage(formData: FormData) {
  const user = await requireUserOrThrow();
  const requestId = String(formData.get('requestId') ?? '');
  const body = String(formData.get('body') ?? '').trim();
  if (!requestId || body.length < 1 || body.length > 4000) return;

  const rows = await db
    .select({ id: quoteRequests.id, userId: quoteRequests.userId, code: quoteRequests.code })
    .from(quoteRequests)
    .where(and(eq(quoteRequests.id, requestId), eq(quoteRequests.userId, user.id)))
    .limit(1);
  if (!rows[0]) return;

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
    author: 'cliente',
    authorUserId: user.id,
    body,
  });
  await db.update(conversations).set({ lastMessageAt: new Date() }).where(eq(conversations.id, conversationId));
  await db.insert(auditLogs).values({
    actorId: user.id,
    action: 'message.customer.create',
    entity: 'quote_requests',
    entityId: requestId,
  });

  const staffConversation = await db.select({ id: conversations.id }).from(conversations).where(eq(conversations.id, conversationId));
  void staffConversation;

  revalidatePath('/account/preventivi');
  revalidatePath('/admin/richieste/' + requestId);
}

export async function updatePreferences(formData: FormData) {
  const user = await requireUserOrThrow();
  const marketing = formData.get('marketing') === 'on';
  await db.update(users).set({ marketingOptIn: marketing }).where(eq(users.id, user.id));
  await db.insert(profiles).values({ userId: user.id }).onConflictDoNothing();
  revalidatePath('/account/impostazioni');
}

export async function requestAccountDeletion(formData: FormData) {
  const user = await requireUserOrThrow();
  const confirmation = String(formData.get('confirm') ?? '').toUpperCase();
  const expected = 'ELIMINA';
  if (confirmation !== expected) return;

  await db.insert(accountDeletionRequests).values({
    userId: user.id,
    reason: String(formData.get('reason') ?? '').slice(0, 500),
  });
  await db.insert(auditLogs).values({
    actorId: user.id,
    action: 'account.delete.request',
    entity: 'users',
    entityId: user.id,
  });
  revalidatePath('/account/impostazioni');
}

export async function markNotificationsRead() {
  const user = await requireUserOrThrow();
  await db.update(notifications).set({ readAt: new Date() }).where(eq(notifications.userId, user.id));
  revalidatePath('/account/notifiche');
}

export async function signOut() {
  await revokeCurrentSession();
  revalidatePath('/');
}
