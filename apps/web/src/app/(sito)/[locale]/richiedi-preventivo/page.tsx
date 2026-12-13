import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { QuoteForm } from '@/components/forms/QuoteForm';
import { getProductBySlug } from '@/lib/content';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.seo.quoteTitle,
    description: t.quote.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/richiedi-preventivo'),
      languages: { it: absoluteUrl('it', '/richiedi-preventivo'), en: absoluteUrl('en', '/richiedi-preventivo') },
    },
  };
}

export default async function QuotePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const sp = await searchParams;
  const t = getDictionary(locale);
  const product = typeof sp.candela === 'string' ? await getProductBySlug(sp.candela) : null;

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={t.quote.title}
        kicker={t.quote.kicker}
        title={t.quote.title}
        intro={t.quote.intro}
        showConcept={false}
      />

      <div className="contenitore mt-12 grid gap-12 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="scheda p-6 sm:p-8">
          <QuoteForm
            locale={locale}
            t={t.quote}
            suggestedProduct={product ? (locale === 'it' ? product.nameIt : product.nameEn) : undefined}
          />
        </div>

        <aside className="space-y-5">
          <div className="rounded-sm border border-bosco/10 bg-carta/70 p-6">
            <p className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.2em] text-oro-scuro">
              <ShieldCheck size={15} aria-hidden="true" /> {t.quote.note}
            </p>
            <p className="mt-3 text-[0.8125rem] leading-relaxed text-testo-soft">
              {locale === 'it'
                ? 'Riceverai un codice progetto e potrai seguire lo stato della richiesta nella tua area. Nessun pagamento viene richiesto in questa fase.'
                : 'You will receive a project code and can follow the request status in your account. No payment is requested at this stage.'}
            </p>
          </div>
          <div className="rounded-sm border border-oro/35 bg-oro/5 p-6">
            <p className="font-titoli text-[1.2rem] text-bosco">{t.quote.configHint}</p>
            <Link href={link(locale, '/crea-la-tua-candela')} className="bottone bottone-primario mt-4 w-full !py-2.5 !text-[0.6875rem]">
              {t.quote.configCta} <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
          <div className="rounded-sm border border-bosco/10 p-6 text-[0.75rem] leading-relaxed text-testo-muto">
            {locale === 'it'
              ? 'Per progetti complessi allega disegni o modelli dal configuratore: i file restano privati e vengono verificati prima dell’uso.'
              : 'For complex projects attach drawings or models from the configurator: files stay private and are checked before use.'}
          </div>
        </aside>
      </div>
    </div>
  );
}
