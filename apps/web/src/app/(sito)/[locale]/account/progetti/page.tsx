import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
import { customProjects } from '@celestyria/database/schema';
import { getDictionary } from '@celestyria/i18n';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDate, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function AccountProjects({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const user = await getSessionUser();
  if (!user) return null;

  const projects = await db
    .select()
    .from(customProjects)
    .where(eq(customProjects.userId, user.id))
    .orderBy(desc(customProjects.updatedAt));

  if (projects.length === 0) {
    return (
      <div className="rounded-sm border border-dashed border-bosco/25 bg-carta/60 p-10 text-center">
        <p className="font-titoli text-[1.5rem] text-bosco">{t.account.emptyProjects}</p>
        <Link href={link(locale, '/crea-la-tua-candela')} className="bottone bottone-primario mt-6 inline-flex">
          {t.cta.create}
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-titoli text-[1.6rem] text-bosco">{t.account.nav.projects}</h2>
      <ul className="mt-5 space-y-3">
        {projects.map((project) => (
          <li key={project.id} className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-bosco/10 bg-carta/70 p-5">
            <div>
              <p className="font-titoli text-[1.15rem] text-bosco">{project.title}</p>
              <p className="mt-1 text-[0.75rem] text-testo-muto">
                {t.account.lastUpdate}: {formatDate(project.updatedAt, locale)} · {t.common.quantity} {project.quantity}
              </p>
            </div>
            <span className="badge">{project.status}</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-[0.75rem] text-testo-muto">{t.configurator.guestNote}</p>
    </div>
  );
}
