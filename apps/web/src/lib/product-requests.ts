import 'server-only';
import { eq } from 'drizzle-orm';
import {
  auditLogs,
  conversations,
  notifications,
  quoteRequests,
  quoteStatusHistory,
  userRoles,
} from '@celestyria/database/schema';
import type { QuoteStatus, SessionUser } from '@celestyria/shared-types';
import { db } from './db';
import { renderEmail, sendEmail } from './email';
import { generateQuoteCode } from './quotes';

/**
 * Product requests: a booking (availability only) or a short question about a
 * creation. Both use the quote pipeline so the atelier sees one queue, and
 * neither creates an order or a payment.
 */

export type ProductRequestKind = 'prenotazione' | 'informazioni' | 'lista';

/** One creation inside a cumulative request from the Wish List. */
export interface WishlistItemInput {
  slug: string;
  name: string;
  quantity: number;
  variant?: string;
  note?: string;
}

export interface ProductRequestInput {
  kind: ProductRequestKind;
  productSlug: string;
  items?: WishlistItemInput[];
  /** Gift composition details: packaging, ribbon, dedication, occasion. */
  gift?: Record<string, string | undefined>;
  productName: string;
  variant?: string;
  color?: string;
  size?: string;
  quantity: number;
  packaging?: string;
  desiredDate?: string;
  notes?: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  submissionKey: string;
  locale: 'it' | 'en';
}

export interface CreatedProductRequest {
  id: string;
  code: string;
  status: QuoteStatus;
}

const TITLES: Record<ProductRequestKind, { it: string; en: string }> = {
  prenotazione: { it: 'Richiesta di prenotazione', en: 'Booking request' },
  informazioni: { it: 'Richiesta informazioni', en: 'Information request' },
  lista: { it: 'Richiesta dalla Lista delle Meraviglie', en: 'Request from the Wish List' },
};

const SOURCE_PAGES: Record<ProductRequestKind, string> = {
  prenotazione: 'richiedi-prenotazione',
  informazioni: 'richiesta-informazioni',
  lista: 'preferiti',
};

export async function createProductRequest(
  input: ProductRequestInput,
  user: SessionUser | null,
): Promise<CreatedProductRequest> {
  // Idempotency: the same submissionKey never creates two requests.
  const existing = await db
    .select({ id: quoteRequests.id, code: quoteRequests.code, status: quoteRequests.status })
    .from(quoteRequests)
    .where(eq(quoteRequests.submissionKey, input.submissionKey))
    .limit(1);
  if (existing[0]) {
    return {
      id: existing[0].id,
      code: existing[0].code,
      status: existing[0].status as QuoteStatus,
    };
  }

  const code = generateQuoteCode();
  const configuration =
    input.kind === 'lista'
      ? { kind: 'lista', items: input.items ?? [], gift: input.gift ?? null }
      : {
          kind: input.kind,
          productSlug: input.productSlug,
          productName: input.productName,
          variant: input.variant || null,
          color: input.color || null,
          size: input.size || null,
          packaging: input.packaging || null,
          message: input.kind === 'informazioni' ? input.notes || null : null,
        };

  const [created] = await db
    .insert(quoteRequests)
    .values({
      code,
      userId: user?.id ?? null,
      customerName: input.customerName,
      customerEmail: input.customerEmail,
      customerPhone: input.customerPhone || null,
      sourcePage: SOURCE_PAGES[input.kind],
      notes: input.notes || null,
      configuration,
      quantity: input.quantity,
      desiredDate: input.desiredDate || null,
      status: 'nuova',
      submissionKey: input.submissionKey,
    })
    .returning({ id: quoteRequests.id, code: quoteRequests.code, status: quoteRequests.status });

  if (!created) throw new Error('REQUEST_CREATE_FAILED');

  await db.insert(quoteStatusHistory).values({
    quoteRequestId: created.id,
    fromStatus: null,
    toStatus: 'nuova',
    note: TITLES[input.kind][input.locale],
    changedBy: null,
  });

  await db.insert(conversations).values({ quoteRequestId: created.id, lastMessageAt: new Date() });

  const staff = await db.select({ userId: userRoles.userId }).from(userRoles);
  for (const staffId of [...new Set(staff.map((row) => row.userId))]) {
    await db.insert(notifications).values({
      userId: staffId,
      audience: 'atelier',
      kind:
        input.kind === 'prenotazione'
          ? 'prenotazione_nuova'
          : input.kind === 'lista'
            ? 'richiesta_ricevuta'
            : 'informazioni_nuove',
      title: `${TITLES[input.kind].it} ${created.code}`,
      body: `${input.customerName} — ${input.productName}`,
      url: `/admin/richieste/${created.id}`,
    });
  }

  if (user) {
    await db.insert(notifications).values({
      userId: user.id,
      audience: 'cliente',
      kind: 'richiesta_ricevuta',
      title: `${TITLES[input.kind][input.locale]} ${created.code}`,
      body:
        input.kind === 'prenotazione'
          ? 'La richiesta di disponibilità è registrata. Non è un ordine e non comporta pagamenti.'
          : 'La tua domanda è registrata. L’atelier risponderà all’indirizzo indicato.',
      url: '/account/preventivi',
    });
  }

  await db.insert(auditLogs).values({
    actorId: user?.id ?? null,
    action:
      input.kind === 'prenotazione' ? 'booking.create' : input.kind === 'lista' ? 'wishlist.create' : 'information.create',
    entity: 'quote_requests',
    entityId: created.id,
    payload: { code: created.code, productSlug: input.productSlug, items: input.items?.length ?? 0 },
  });

  await sendEmail({
    to: input.customerEmail,
    subject: `CELESTYRIA — ${TITLES[input.kind][input.locale].toLowerCase()} (${created.code})`,
    template: 'quote_received',
    quoteRequestId: created.id,
    html: renderEmail(
      input.kind === 'prenotazione' ? 'Richiesta di prenotazione ricevuta' : 'Domanda ricevuta',
      [
        `Grazie ${escapeText(input.customerName)}. La richiesta è registrata con il codice <strong>${created.code}</strong>.`,
        input.kind === 'prenotazione'
          ? 'La prenotazione è una richiesta di disponibilità e non un ordine. Non comporta alcun pagamento. L’atelier ti confermerà la disponibilità alla data indicata.'
          : 'L’atelier risponderà alla tua domanda all’indirizzo indicato.',
      ],
      { label: 'Apri la scheda', href: `${process.env.APP_URL?.replace(/\/$/, '') || 'http://localhost:3004'}/api/v1/quotes/${created.id}/pdf` },
    ),
    text: `${TITLES[input.kind][input.locale]} ${created.code}: richiesta ricevuta. Nessun ordine, nessun pagamento.`,
  });

  return { id: created.id, code: created.code, status: created.status as QuoteStatus };
}

function escapeText(value: string): string {
  return value.replace(/[<>&"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[char] ?? char);
}
