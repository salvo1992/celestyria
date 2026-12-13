import Link from 'next/link';
import { Instagram, Mail } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';
import { getDictionary } from '@celestyria/i18n';
import { LogoMaster } from '@/components/brand/Logo';
import { NewsletterForm } from '@/components/forms/NewsletterForm';
import { footerNav } from '@/lib/site';

export function SiteFooter({ locale, prefix }: { locale: Locale; prefix: (path: string) => string }) {
  const t = getDictionary(locale);
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-24 overflow-hidden bg-notte text-avorio">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.16]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 60% 50% at 15% 0%, rgba(199,166,107,0.55), transparent 60%), radial-gradient(ellipse 50% 60% at 90% 90%, rgba(184,161,217,0.35), transparent 65%)',
        }}
      />
      <div className="contenitore relative">
        <div className="grid gap-12 border-b border-avorio/12 py-16 lg:grid-cols-[1.15fr_2fr] lg:gap-16">
          <div>
            <LogoMaster variant="chiaro" width={210} className="opacity-95" />
            <p className="mt-6 max-w-sm text-[0.875rem] leading-relaxed text-avorio/70">{t.footer.brandNote}</p>
            <p className="mt-4 max-w-sm text-[0.8125rem] leading-relaxed text-avorio/55">{t.footer.vat}</p>
            <div className="mt-6 flex items-center gap-4">
              <a
                href="mailto:atelier@celestyria.it"
                className="inline-flex items-center gap-2 text-[0.75rem] uppercase tracking-[0.14em] text-oro transition-colors hover:text-avorio"
              >
                <Mail size={14} aria-hidden="true" /> atelier@celestyria.it
              </a>
            </div>
            <p className="mt-4 flex items-center gap-2 text-[0.75rem] text-avorio/45">
              <Instagram size={14} aria-hidden="true" />
              {t.footer.socialSoon}
            </p>
          </div>

          <div className="grid gap-10 sm:grid-cols-3">
            <FooterColumn title={t.footer.atelier} items={footerNav.atelier} prefix={prefix} />
            <FooterColumn title={t.footer.projects} items={footerNav.progetti} prefix={prefix} />
            <FooterColumn title={t.footer.info} items={footerNav.info} prefix={prefix} />
          </div>
        </div>

        <div className="grid gap-10 border-b border-avorio/12 py-12 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="font-titoli text-[1.6rem] text-avorio">{t.footer.newsletterTitle}</h2>
            <p className="mt-2 max-w-md text-[0.875rem] text-avorio/65">{t.footer.newsletterBody}</p>
          </div>
          <NewsletterForm
            tone="chiaro"
            source="footer"
            labels={{
              label: t.newsletter.label,
              placeholder: t.newsletter.placeholder,
              consent: t.newsletter.consent,
              submit: t.newsletter.submit,
              success: t.newsletter.success,
              error: t.newsletter.error,
              already: t.newsletter.already,
            }}
          />
        </div>

        <div className="flex flex-col gap-6 py-8 text-[0.75rem] text-avorio/55 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label={t.footer.legal} className="flex flex-wrap gap-x-6 gap-y-2">
            {footerNav.legale.map((item) => (
              <Link key={item.href} href={prefix(item.href)} className="transition-colors hover:text-oro">
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              className="transition-colors hover:text-oro"
              data-cookie-settings="true"
              aria-label={t.footer.cookieSettings}
            >
              {t.footer.cookieSettings}
            </button>
          </nav>
          <div className="flex flex-col gap-1 lg:items-end">
            <p>
              © {year} CELESTYRIA. {t.footer.rights}
            </p>
            <p className="flex items-center gap-2 lg:justify-end text-avorio/45">
              {/* eslint-disable-next-line @next/next/no-img-element -- mark file for The Viking of the Web */}
              <img
                src="/brand/viking-mark.svg"
                alt=""
                aria-hidden="true"
                width={16}
                height={16}
                className="h-4 w-4 shrink-0 opacity-80"
              />
              <span>
                {t.footer.developer} · {t.footer.developerNote}
              </span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  items,
  prefix,
}: {
  title: string;
  items: Array<{ href: string; label: string }>;
  prefix: (path: string) => string;
}) {
  return (
    <div>
      <h3 className="mb-4 text-[0.625rem] font-semibold uppercase tracking-[0.24em] text-oro">{title}</h3>
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={prefix(item.href)} className="text-[0.8125rem] text-avorio/70 transition-colors hover:text-avorio">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
