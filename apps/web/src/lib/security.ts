import 'server-only';
import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { and, eq, gt, sql } from 'drizzle-orm';
import { rateLimits } from '@celestyria/database/schema';
import { db } from './db';

/** Origin check for state-changing requests (CSRF defence, together with SameSite=Lax). */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true; // same-origin form posts without Origin header
  const appUrl = process.env.APP_URL;
  const allowed = new Set<string>();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).origin);
    } catch {
      /* ignore malformed APP_URL */
    }
  }
  // Extra origins (preview proxies, custom domains) are explicit configuration,
  // never a wildcard.
  for (const entry of (process.env.ALLOWED_ORIGINS ?? '').split(',')) {
    const value = entry.trim();
    if (!value) continue;
    try {
      allowed.add(new URL(value).origin);
    } catch {
      /* ignore malformed entries */
    }
  }
  const host = request.headers.get('host');
  const forwardedHost = request.headers.get('x-forwarded-host');
  if (forwardedHost) {
    try {
      if (new URL(origin).host === forwardedHost) return true;
    } catch {
      return false;
    }
  }
  if (host) {
    // Behind a TLS-terminating proxy the request URL is http while the browser
    // origin is https: compare hosts, not schemes.
    try {
      if (new URL(origin).host === host) return true;
    } catch {
      return false;
    }
    allowed.add(`http://${host}`);
    allowed.add(`https://${host}`);
  }
  return allowed.has(origin);
}

export function correlationId(): string {
  return crypto.randomUUID();
}

export function jsonError(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json(
    { error: message, correlationId: correlationId(), ...extra },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Persistent rate limit: a counter per key in PostgreSQL.
 * Works across serverless instances (no in-memory state).
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - windowSeconds * 1000);
  const id = key.slice(0, 150);

  const existing = await db.select().from(rateLimits).where(eq(rateLimits.key, id)).limit(1);
  const row = existing[0];

  if (!row || row.windowStart < windowStart) {
    await db
      .insert(rateLimits)
      .values({ key: id, count: 1, windowStart: now })
      .onConflictDoUpdate({ target: rateLimits.key, set: { count: 1, windowStart: now } });
    return { allowed: true, remaining: limit - 1, resetAt: new Date(now.getTime() + windowSeconds * 1000) };
  }

  if (row.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: new Date(row.windowStart.getTime() + windowSeconds * 1000) };
  }

  await db
    .update(rateLimits)
    .set({ count: sql`${rateLimits.count} + 1` })
    .where(and(eq(rateLimits.key, id), gt(rateLimits.windowStart, windowStart)));

  return { allowed: true, remaining: limit - row.count - 1, resetAt: new Date(row.windowStart.getTime() + windowSeconds * 1000) };
}

export function clientKey(request: Request, scope: string): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || request.headers.get('x-real-ip') || 'local';
  return `${scope}:${crypto.createHash('sha256').update(ip).digest('hex').slice(0, 32)}`;
}

export function hashIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  const salt = process.env.AUTH_SECRET ?? 'celestyria';
  return crypto.createHash('sha256').update(`${forwarded}:${salt}`).digest('hex');
}

/** Very small HTML sanitiser for user-provided plain text rendered in emails/PDF. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
