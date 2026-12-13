import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail, MapPin, MessageSquare } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { ContactForm } from '@/components/forms/ContactForm';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.seo.contactTitle,
    description: t.contact.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/contatti'),
      languages: { it: absoluteUrl('it', '/contatti'), en: absoluteUrl('en', '/contatti') },
    },
  };
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={t.contact.title}
        kicker={t.contact.kicker}
        title={t.contact.title}
        intro={t.contact.intro}
        showConcept={false}
      />

      <div className="contenitore mt-12 grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="scheda p-6 sm:p-8">
          <ContactForm
            locale={locale}
            labels={{
              name: t.contact.name,
              email: t.contact.email,
              phone: t.contact.phone,
              subject: t.contact.subject,
              message: t.contact.message,
              privacy: t.contact.privacy,
              submit: t.contact.submit,
              sending: t.contact.sending,
              success: t.contact.success,
              error: t.contact.error,
              responseTime: t.contact.responseTime,
            }}
          />
        </div>

        <aside className="space-y-6">
          <div className="rounded-sm border border-bosco/10 bg-carta/70 p-6">
            <p className="kicker">{t.contact.directTitle}</p>
            <ul className="mt-4 space-y-4 text-[0.875rem] text-testo-soft">
              <li className="flex items-start gap-3">
                <Mail size={16} className="mt-0.5 shrink-0 text-oro-scuro" aria-hidden="true" />
                <a href="mailto:atelier@celestyria.it" className="link-sottile">
                  atelier@celestyria.it
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MessageSquare size={16} className="mt-0.5 shrink-0 text-oro-scuro" aria-hidden="true" />
                <Link href={link(locale, '/richiedi-preventivo')} className="link-sottile">
                  {t.cta.quote}
                </Link>
              </li>
              <li className="flex items-start gap-3">
                <MapPin size={16} className="mt-0.5 shrink-0 text-oro-scuro" aria-hidden="true" />
                <span>{locale === 'it' ? 'Italia — sede in definizione' : 'Italy — location to be confirmed'}</span>
              </li>
            </ul>
            <p className="mt-5 border-t border-bosco/10 pt-4 text-[0.75rem] leading-relaxed text-testo-muto">
              {t.contact.responseTime}
            </p>
          </div>

          <div className="rounded-sm border border-oro/35 bg-oro/5 p-6">
            <p className="font-titoli text-[1.2rem] text-bosco">{t.cta.create}</p>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-testo-soft">{t.quote.configHint}</p>
            <Link href={link(locale, '/crea-la-tua-candela')} className="bottone bottone-primario mt-4 w-full !py-2.5 !text-[0.6875rem]">
              {t.quote.configCta}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
