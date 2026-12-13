import 'server-only';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { profiles, sessions, userRoles, users } from '@celestyria/database/schema';
import { USER_ROLES, type SessionUser, type UserRole } from '@celestyria/shared-types';
import { db } from './db';

/**
 * Cookie session auth for the web app.
 * - The raw token exists only in an HttpOnly cookie; the database stores its SHA-256.
 * - 30 day sliding expiry, revocation on logout, per-device sessions.
 * - Mobile clients use short access tokens + refresh rotation (documented in docs/api).
 */

export const SESSION_COOKIE = 'celestyria_session';
const SESSION_DAYS = 30;

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: string, userAgent?: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(sessions).values({
    userId,
    tokenHash: hashToken(token),
    userAgent: userAgent?.slice(0, 390) ?? null,
    expiresAt,
  });
  return token;
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.SESSION_COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      disabled: users.isDisabled,
      sessionId: sessions.id,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, hashToken(token)),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date()),
        eq(users.isDisabled, false),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const roles = await db.select({ role: userRoles.role }).from(userRoles).where(eq(userRoles.userId, row.id));
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    roles: roles.map((item) => item.role).filter((role): role is UserRole => USER_ROLES.includes(role)),
  };
}

export async function revokeCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.update(sessions).set({ revokedAt: new Date() }).where(eq(sessions.tokenHash, hashToken(token)));
  }
  await clearSessionCookie();
}

export async function isAdmin(): Promise<boolean> {
  const user = await getSessionUser();
  return Boolean(user && user.roles.length > 0);
}

export function can(user: SessionUser | null, permission: Permission): boolean {
  if (!user) return false;
  const roles = user.roles;
  if (roles.includes('super_admin')) return true;
  switch (permission) {
    case 'admin.access':
      return roles.length > 0;
    case 'catalogue.manage':
      return roles.includes('admin') || roles.includes('catalogo');
    case 'quotes.manage':
      return roles.includes('admin') || roles.includes('preventivi');
    case 'cms.manage':
      return roles.includes('admin') || roles.includes('marketing');
    case 'users.manage':
      return roles.includes('admin');
    case 'flags.manage':
      return roles.includes('admin');
    default:
      return false;
  }
}

export type Permission =
  | 'admin.access'
  | 'catalogue.manage'
  | 'quotes.manage'
  | 'cms.manage'
  | 'users.manage'
  | 'flags.manage';

export async function verifyPassword(email: string, password: string) {
  const rows = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
  const user = rows[0];
  if (!user || user.isDisabled) return null;
  if (user.lockedUntil && user.lockedUntil > new Date()) return null;

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    const failed = user.failedLoginCount + 1;
    await db
      .update(users)
      .set({
        failedLoginCount: failed,
        lockedUntil: failed >= 8 ? new Date(Date.now() + 15 * 60 * 1000) : null,
      })
      .where(eq(users.id, user.id));
    return null;
  }

  await db
    .update(users)
    .set({ failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() })
    .where(eq(users.id, user.id));
  return user;
}

export async function registerUser(input: {
  email: string;
  password: string;
  displayName: string;
  marketingOptIn?: boolean;
}): Promise<{ ok: true; userId: string } | { ok: false; error: 'email_taken' }> {
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
  if (existing.length > 0) return { ok: false, error: 'email_taken' };

  const passwordHash = await bcrypt.hash(input.password, 12);
  const [user] = await db
    .insert(users)
    .values({
      email: input.email,
      passwordHash,
      displayName: input.displayName,
      marketingOptIn: input.marketingOptIn ?? false,
    })
    .returning({ id: users.id });

  if (!user) return { ok: false, error: 'email_taken' };
  await db.insert(profiles).values({ userId: user.id }).onConflictDoNothing();
  return { ok: true, userId: user.id };
}

export function requireUser(user: SessionUser | null): SessionUser {
  if (!user) throw new Error('UNAUTHENTICATED');
  return user;
}
