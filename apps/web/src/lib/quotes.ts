import 'server-only';
import crypto from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import {
  auditLogs,
  conversations,
  customProjects,
  notifications,
  projectConfigurations,
  quoteRequests,
  quoteStatusHistory,
  userRoles,
} from '@celestyria/database/schema';
import {
  QUOTE_STATUS_TRANSITIONS,
  type QuoteStatus,
  type SessionUser,
} from '@celestyria/shared-types';
import type { QuoteRequestInput } from '@celestyria/validation';
import { db } from './db';
import { sendEmail, renderEmail } from './email';
import { appUrl } from './site';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateQuoteCode(): string {
  const now = new Date();
  const yymm = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
  let suffix = '';
  const bytes = crypto.randomBytes(5);
  for (const byte of bytes) suffix += ALPHABET[byte % ALPHABET.length];
  return `CS-${yymm}-${suffix}`;
}

/** Baseline assessment priority — never promises feasibility. */
export function initialStatus(): QuoteStatus {
  return 'in_valutazione';
}

export interface CreatedQuote {
  id: string;
  code: string;
  status: QuoteStatus;
}

export async function createQuoteRequest(
  input: QuoteRequestInput,
  user: SessionUser | null,
  context: { locale: 'it' | 'en'; sourcePage?: string },
): Promise<CreatedQuote> {
  // Idempotency: the same submissionKey never creates two requests.
  const existing = await db
    .select({ id: quoteRequests.id, code: quoteRequests.code, status: quoteRequests.status })
    .from(quoteRequests)
    .where(eq(quoteRequests.submissionKey, input.submissionKey))
    .limit(1);
  if (existing[0]) {
    return { id: existing[0].id, code: existing[0].code, status: existing[0].status as QuoteStatus };
  }

  const [project] = await db
    .insert(customProjects)
    .values({
      userId: user?.id ?? null,
      title: input.projectTitle,
      status: 'inviato',
      currentStep: 'riepilogo',
      configuration: input.configuration as unknown as Record<string, unknown>,
      quantity: input.configuration.quantity,
      submittedAt: new Date(),
    })
    .returning({ id: customProjects.id });

  if (project) {
    await db.insert(projectConfigurations).values({
      projectId: project.id,
      step: 'riepilogo',
      payload: input.configuration as unknown as Record<string, unknown>,
    });
  }

  const code = generateQuoteCode();
  const [created] = await db
    .insert(quoteRequests)
    .values({
      code,
      userId: user?.id ?? null,
      projectId: project?.id ?? null,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone || null,
      company: input.company || null,
      sourcePage: context.sourcePage ?? 'crea-la-tua-candela',
      notes: input.notes || null,
      configuration: input.configuration as unknown as Record<string, unknown>,
      quantity: input.configuration.quantity,
      budgetLabel: input.configuration.budget || null,
      desiredDate: input.configuration.desiredDate || null,
      status: initialStatus(),
      submissionKey: input.submissionKey,
      marketingConsent: Boolean(input.marketingConsent),
    })
    .returning({ id: quoteRequests.id, code: quoteRequests.code, status: quoteRequests.status });

  if (!created) throw new Error('QUOTE_CREATE_FAILED');

  await db.insert(quoteStatusHistory).values({
    quoteRequestId: created.id,
    fromStatus: null,
    toStatus: 'in_valutazione',
    note: 'Richiesta ricevuta dal configuratore',
    changedBy: null,
  });

  await db.insert(conversations).values({ quoteRequestId: created.id, lastMessageAt: new Date() });

  // Internal notification for every staff member with quote permissions.
  const staff = await db.select({ userId: userRoles.userId }).from(userRoles);
  const uniqueStaff = [...new Set(staff.map((row) => row.userId))];
  for (const staffId of uniqueStaff) {
    await db.insert(notifications).values({
      userId: staffId,
      audience: 'atelier',
      kind: 'richiesta_nuova',
      title: `Nuova richiesta ${created.code}`,
      body: `${input.customerName} — ${input.projectTitle}`,
      url: `/admin/richieste/${created.id}`,
    });
  }

  if (user) {
    await db.insert(notifications).values({
      userId: user.id,
      audience: 'cliente',
      kind: 'richiesta_ricevuta',
      title: `Richiesta ${created.code} ricevuta`,
      body: 'L’atelier ha ricevuto il tuo progetto e lo sta valutando.',
      url: `/account/preventivi`,
    });
  }

  await db.insert(auditLogs).values({
    actorId: user?.id ?? null,
    action: 'quote_request.create',
    entity: 'quote_requests',
    entityId: created.id,
    payload: { code: created.code, sourcePage: context.sourcePage },
  });

  const mail = await sendEmail({
    to: input.customerEmail,
    subject: `CELESTYRIA — richiesta ricevuta (${created.code})`,
    template: 'quote_received',
    quoteRequestId: created.id,
    html: renderEmail(
      'Abbiamo ricevuto la tua idea',
      [
        `Grazie ${escapeText(input.customerName)}. La tua richiesta è registrata con il codice <strong>${created.code}</strong>.`,
        'Stiamo valutando forma, materiali e fattibilità. Ti scriveremo all’indirizzo indicato. La richiesta non è un ordine e non comporta alcun pagamento.',
      ],
      { label: 'Apri la scheda progetto', href: `${appUrl()}/api/v1/projects/${created.id}/pdf` },
    ),
    text: `Richiesta ${created.code} ricevuta. La richiesta non è un ordine.`,
  });

  if (mail.status === 'disabled') {
    await db
      .update(quoteRequests)
      .set({ notes: sql`coalesce(${quoteRequests.notes}, '')` })
      .where(eq(quoteRequests.id, created.id));
  }

  return { id: created.id, code: created.code, status: created.status as QuoteStatus };
}

export function canTransition(from: QuoteStatus, to: QuoteStatus): boolean {
  return QUOTE_STATUS_TRANSITIONS[from].includes(to);
}

export async function changeStatus(
  requestId: string,
  to: QuoteStatus,
  actor: SessionUser,
  note?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rows = await db.select().from(quoteRequests).where(eq(quoteRequests.id, requestId)).limit(1);
  const request = rows[0];
  if (!request) return { ok: false, error: 'NOT_FOUND' };
  const from = request.status as QuoteStatus;
  if (from === to) return { ok: false, error: 'SAME_STATUS' };
  if (!canTransition(from, to)) return { ok: false, error: 'INVALID_TRANSITION' };

  await db.update(quoteRequests).set({ status: to, updatedAt: new Date() }).where(eq(quoteRequests.id, requestId));
  await db.insert(quoteStatusHistory).values({
    quoteRequestId: requestId,
    fromStatus: from,
    toStatus: to,
    note: note || null,
    changedBy: actor.id,
  });
  await db.insert(auditLogs).values({
    actorId: actor.id,
    action: 'quote_request.status',
    entity: 'quote_requests',
    entityId: requestId,
    payload: { from, to },
  });

  if (request.userId) {
    await db.insert(notifications).values({
      userId: request.userId,
      audience: 'cliente',
      kind: 'stato_aggiornato',
      title: `Richiesta ${request.code}: nuovo stato`,
      body: 'Lo stato della tua richiesta è stato aggiornato.',
      url: '/account/preventivi',
    });
  }

  await sendEmail({
    to: request.customerEmail,
    subject: `CELESTYRIA — aggiornamento richiesta ${request.code}`,
    template: 'quote_status',
    quoteRequestId: requestId,
    html: renderEmail('Aggiornamento sulla tua richiesta', [
      `Lo stato della richiesta <strong>${request.code}</strong> è ora: <strong>${to.replace(/_/g, ' ')}</strong>.`,
      'Puoi seguire il progetto nella tua area riservata.',
    ]),
    text: `Richiesta ${request.code}: nuovo stato ${to}.`,
  });

  return { ok: true };
}

function escapeText(value: string): string {
  return value.replace(/[<>&"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[char] ?? char);
}

export async function listQuoteRequestsForUser(userId: string) {
  return db
    .select()
    .from(quoteRequests)
    .where(and(eq(quoteRequests.userId, userId), sql`${quoteRequests.status} <> 'archiviato'`))
    .orderBy(sql`${quoteRequests.createdAt} DESC`);
}
