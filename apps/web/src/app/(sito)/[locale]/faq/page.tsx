import type { Metadata } from 'next';
import Link from 'next/link';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { getFaqs } from '@/lib/content';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.seo.faqTitle,
    description: t.faq.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/faq'),
      languages: { it: absoluteUrl('it', '/faq'), en: absoluteUrl('en', '/faq') },
    },
  };
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const faqs = await getFaqs();

  const groups = [
    { key: 'generale', label: t.faq.categories.generale },
    { key: 'progetti', label: t.faq.categories.progetti },
    { key: 'materiali', label: t.faq.categories.materiali },
    { key: 'spedizioni', label: t.faq.categories.spedizioni },
  ];

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={t.faq.title}
        kicker={t.faq.kicker}
        title={t.faq.title}
        intro={t.faq.intro}
        showConcept={false}
      />

      <div className="contenitore mt-12 max-w-3xl">
        {groups.map((group) => {
          const items = faqs.filter((faq) => faq.category === group.key);
          if (items.length === 0) return null;
          return (
            <section key={group.key} className="mb-10">
              <h2 className="text-[0.6875rem] font-semibold uppercase tracking-[0.26em] text-oro-scuro">{group.label}</h2>
              <div className="mt-4 divide-y divide-bosco/10 border-y border-bosco/10">
                {items.map((faq) => (
                  <details key={faq.id} className="group py-4">
                    <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-titoli text-[1.15rem] text-bosco">
                      {locale === 'it' ? faq.questionIt : faq.questionEn}
                      <span className="mt-1 shrink-0 text-oro transition-transform group-open:rotate-45" aria-hidden="true">
                        +
                      </span>
                    </summary>
                    <p className="mt-3 text-[0.9rem] leading-relaxed text-testo-soft">
                      {locale === 'it' ? faq.answerIt : faq.answerEn}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          );
        })}

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-sm border border-bosco/10 bg-lilla-chiaro/40 p-6 sm:flex-row sm:items-center">
          <p className="font-titoli text-[1.25rem] text-bosco">{t.contact.intro}</p>
          <Link href={link(locale, '/contatti')} className="bottone bottone-primario">
            {t.faq.contact}
          </Link>
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map((faq) => ({
              '@type': 'Question',
              name: locale === 'it' ? faq.questionIt : faq.questionEn,
              acceptedAnswer: {
                '@type': 'Answer',
                text: locale === 'it' ? faq.answerIt : faq.answerEn,
              },
            })),
          }),
        }}
      />
    </div>
  );
}
