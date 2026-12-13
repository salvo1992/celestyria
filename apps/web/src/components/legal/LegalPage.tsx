import Link from 'next/link';
import { ScrollText } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { legalDocs } from '@/content/legal';
import { link, resolveLocale } from '@/lib/site';

export function LegalPage({ slug, locale: rawLocale }: { slug: keyof typeof legalDocs; locale: string }) {
  const locale = resolveLocale(rawLocale);
  const t = getDictionary(locale);
  const doc = legalDocs[slug]?.[locale];
  const other = legalDocs[slug]?.[locale === 'it' ? 'en' : 'it'];
  const updated = '2026-01';

  if (!doc) return null;

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={doc.title}
        kicker={t.footer.legal}
        title={doc.title}
        intro={doc.intro}
        showConcept={false}
      />

      <div className="contenitore-stretto mt-12">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-oro/35 bg-oro/5 px-4 py-3">
          <p className="flex items-center gap-2 text-[0.75rem] text-testo-soft">
            <ScrollText size={14} className="text-oro-scuro" aria-hidden="true" />
            {t.legal.updated}: {updated}
          </p>
          <p className="text-[0.75rem] text-testo-muto">
            {t.legal.draftNotice}
          </p>
        </div>

        <div className="prosa">
          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-12 grid gap-4 border-t border-bosco/10 pt-6 text-[0.8125rem] sm:grid-cols-2">
          <Link href={link(locale, '/contatti')} className="link-sottile">
            {t.nav.contact}
          </Link>
          <Link
            href={locale === 'it' ? `/en/${slug}` : `/${slug}`}
            className="link-sottile sm:text-right"
            hrefLang={locale === 'it' ? 'en' : 'it'}
          >
            {other?.title ?? ''}
          </Link>
        </div>
      </div>
    </div>
  );
}
