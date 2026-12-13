import { desc, eq } from 'drizzle-orm';
import {
  consentRecords,
  customProjects,
  favorites,
  notifications,
  profiles,
  quoteRequests,
  userRoles,
} from '@celestyria/database/schema';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { jsonError } from '@/lib/security';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Data portability export (GDPR art. 20): machine-readable JSON of own data. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return jsonError('Non autorizzato.', 401);

  const [profile, requests, projects, favouriteRows, notificationRows, consents, roles] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.userId, user.id)).limit(1),
    db.select().from(quoteRequests).where(eq(quoteRequests.userId, user.id)).orderBy(desc(quoteRequests.createdAt)),
    db.select().from(customProjects).where(eq(customProjects.userId, user.id)),
    db.select().from(favorites).where(eq(favorites.userId, user.id)),
    db.select().from(notifications).where(eq(notifications.userId, user.id)),
    db.select().from(consentRecords).where(eq(consentRecords.userId, user.id)),
    db.select().from(userRoles).where(eq(userRoles.userId, user.id)),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      roles: roles.map((row) => row.role),
    },
    profile: profile[0] ?? null,
    quoteRequests: requests,
    projects,
    favourites: favouriteRows,
    notifications: notificationRows,
    consents,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="celestyria-data-${user.id.slice(0, 8)}.json"`,
      'Cache-Control': 'no-store',
    },
  });
}
