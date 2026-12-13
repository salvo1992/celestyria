import { eq } from 'drizzle-orm';
import { quoteRequests } from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { buildProjectSheet } from '@/lib/pdf';
import { clientKey, jsonError, rateLimit } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Project sheet PDF.
 * Access rules: staff, the owning account, or the request code used as an
 * unguessable capability token (the code is sent to the visitor by email and
 * shown after submission). Rate limited to slow down enumeration.
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return jsonError('Richiesta non valida.', 400);

  const limit = await rateLimit(clientKey(request, 'pdf'), 40, 600);
  if (!limit.allowed) return jsonError('Troppe richieste. Riprova tra poco.', 429);

  const rows = await db.select().from(quoteRequests).where(eq(quoteRequests.id, id)).limit(1);
  const quote = rows[0];
  if (!quote) return jsonError('Richiesta non trovata.', 404);

  const user = await getSessionUser();
  const providedCode = new URL(request.url).searchParams.get('code');
  const isOwner = user && quote.userId === user.id;
  const isStaff = Boolean(user && user.roles.length > 0);
  const codeValid = Boolean(providedCode && providedCode === quote.code);

  if (!isOwner && !isStaff && !codeValid) {
    return jsonError('Non autorizzato.', 403);
  }

  const pdf = await buildProjectSheet({
    code: quote.code,
    customerName: quote.customerName,
    customerEmail: quote.customerEmail,
    customerPhone: quote.customerPhone,
    company: quote.company,
    projectTitle: quote.configuration && typeof quote.configuration === 'object' && 'theme' in quote.configuration
      ? String((quote.configuration as Record<string, unknown>).theme || `Progetto ${quote.code}`)
      : `Progetto ${quote.code}`,
    notes: quote.notes,
    createdAt: quote.createdAt,
    configuration: (quote.configuration as Record<string, unknown>) ?? {},
    status: quote.status,
  });

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="celestyria-${quote.code}.pdf"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
