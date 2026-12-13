import 'server-only';
import { eq } from 'drizzle-orm';
import { emailLog } from '@celestyria/database/schema';
import { db } from './db';

/**
 * Email adapter. Resend is used when RESEND_API_KEY is set; otherwise the
 * message is only recorded in `email_log` with status `disabled` so nothing is
 * claimed as sent. The admin interface shows this state.
 */

export type EmailTemplate =
  | 'welcome'
  | 'verify'
  | 'reset'
  | 'quote_received'
  | 'quote_status'
  | 'quote_message'
  | 'contact'
  | 'newsletter';

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
  template: EmailTemplate;
  quoteRequestId?: string;
}

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(payload: EmailPayload): Promise<{ status: 'sent' | 'disabled' | 'error'; id?: string }> {
  const [log] = await db
    .insert(emailLog)
    .values({
      toAddress: payload.to,
      template: payload.template,
      status: emailConfigured() ? 'queued' : 'disabled',
      relatedQuoteId: payload.quoteRequestId ?? null,
    })
    .returning({ id: emailLog.id });

  if (!emailConfigured() || !log) return { status: 'disabled' };

  let attempts = 0;
  while (attempts < 3) {
    attempts += 1;
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM,
          to: payload.to,
          subject: payload.subject,
          html: payload.html,
          text: payload.text,
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as { id?: string };
        await db
          .update(emailLog)
          .set({ status: 'sent', attempts, sentAt: new Date(), providerId: data.id ?? null })
          .where(eq(emailLog.id, log.id));
        return { status: 'sent', id: data.id };
      }
      const text = await response.text();
      await db.update(emailLog).set({ attempts, lastError: text.slice(0, 500) }).where(eq(emailLog.id, log.id));
    } catch (error) {
      await db
        .update(emailLog)
        .set({ attempts, lastError: error instanceof Error ? error.message.slice(0, 500) : 'unknown' })
        .where(eq(emailLog.id, log.id));
    }
    await new Promise((resolve) => setTimeout(resolve, 400 * attempts));
  }
  await db.update(emailLog).set({ status: 'error' }).where(eq(emailLog.id, log.id));
  return { status: 'error' };
}

export function renderEmail(title: string, paragraphs: string[], cta?: { label: string; href: string }): string {
  return `<!doctype html><html lang="it"><body style="margin:0;background:#FAF5E9;font-family:Georgia,serif;color:#292D29">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FAF5E9;padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:560px;background:#FFFCF4;border:1px solid rgba(32,61,50,.12)">
        <tr><td style="padding:32px 32px 8px;text-align:center">
          <div style="font-size:12px;letter-spacing:.35em;color:#A98647">CELESTYRIA</div>
          <div style="font-size:11px;letter-spacing:.2em;color:#203D32;margin-top:6px">CERA DELLE MERAVIGLIE</div>
        </td></tr>
        <tr><td style="padding:16px 32px 8px">
          <h1 style="font-weight:400;font-size:24px;color:#203D32;margin:0 0 16px">${title}</h1>
          ${paragraphs.map((p) => `<p style="font-size:14px;line-height:1.7;color:#4A514A;margin:0 0 14px">${p}</p>`).join('')}
          ${
            cta
              ? `<p style="margin:24px 0"><a href="${cta.href}" style="display:inline-block;background:#203D32;color:#FAF5E9;padding:12px 22px;text-decoration:none;font-family:Arial,sans-serif;font-size:13px;letter-spacing:.1em">${cta.label}</a></p>`
              : ''
          }
        </td></tr>
        <tr><td style="padding:16px 32px 32px;border-top:1px solid rgba(32,61,50,.1);font-family:Arial,sans-serif;font-size:11px;color:#6E746C">
          CELESTYRIA — Cera delle Meraviglie · Developed by The Viking of the Web<br/>
          Hai ricevuto questa email perché hai inviato una richiesta dal nostro sito.
        </td></tr>
      </table>
    </td></tr>
  </table>
  </body></html>`;
}
