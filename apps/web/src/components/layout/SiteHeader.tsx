'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { Heart, Menu, Search, User, X, ChevronDown } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';
import { LogoCompact } from '@/components/brand/Logo';
import { LocaleSwitch } from '@/components/layout/LocaleSwitch';

export interface HeaderLabels {
  menu: string;
  close: string;
  search: string;
  favorites: string;
  account: string;
  create: string;
  quiz: string;
  fragrances: string;
  collections: string;
  catalog: string;
  lab: string;
  gallery: string;
  about: string;
  blog: string;
  faq: string;
  contact: string;
  occasions: string;
  events: string;
  eventsShort: string;
  atelier: string;
  occasionLinks: Array<{ href: string; label: string }>;
  language: string;
  otherLocale: string;
  otherLocaleName: string;
  searchPlaceholder: string;
  searchSubmit: string;
  searchHint: string;
  brandLine: string;
  slogan: string;
}

// Main menu: the seven paths a client needs, in commercial order.
const desktopStart = (labels: HeaderLabels) => [
  { href: '/collezioni', label: labels.collections },
  { href: '/catalogo', label: labels.catalog },
];

const desktopEnd = (labels: HeaderLabels) => [
  { href: '/laboratorio-3d', label: labels.lab },
  { href: '/contatti', label: labels.contact },
];

const mobileItems = (labels: HeaderLabels) => [
  { href: '/collezioni', label: labels.collections },
  { href: '/catalogo', label: labels.catalog },
  { href: '/crea-la-tua-candela', label: labels.create },
  { href: '/quiz', label: labels.quiz },
  { href: '/fragranze', label: labels.fragrances },
  { href: '/bomboniere', label: labels.events },
  { href: '/laboratorio-3d', label: labels.lab },
  { href: '/chi-siamo', label: labels.atelier },
  { href: '/contatti', label: labels.contact },
];

export function SiteHeader({ locale, labels }: { locale: Locale; labels: HeaderLabels }) {
  const prefix = (path: string) => (locale === 'it' ? path : `/en${path === '/' ? '' : path}`);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const panelId = useId();
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (menuOpen || searchOpen) {
      const previous = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = previous;
      };
    }
  }, [menuOpen, searchOpen]);

  useEffect(() => {
    if (searchOpen) searchInput.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        setSearchOpen(false);
        setEventsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <div className="hidden border-b border-bosco/10 bg-bosco text-avorio lg:block">
        <div className="contenitore flex items-center justify-between py-2 text-[0.625rem] uppercase tracking-[0.22em] text-avorio/80">
          <p>{labels.brandLine}</p>
          <p className="flex items-center gap-4">
            <span className="text-oro">{labels.slogan}</span>
          </p>
        </div>
      </div>

      <header
        className={`sticky top-0 z-50 transition-all duration-500 ease-standard ${
          scrolled
            ? 'border-b border-bosco/10 bg-avorio/95 shadow-[0_10px_30px_-24px_rgba(32,61,50,0.6)] backdrop-blur-md'
            : 'border-b border-transparent bg-avorio/70 backdrop-blur-sm'
        }`}
      >
        <div className="contenitore flex items-center justify-between gap-3 py-3 sm:gap-6 lg:py-4 2xl:max-w-[88rem]">
          <LogoCompact locale={locale} className="shrink-0" />

          <nav aria-label="Navigazione principale" className="hidden items-center gap-4 xl:flex xl:gap-5">
            {desktopStart(labels).map((item) => (
              <Link
                key={item.href}
                href={prefix(item.href)}
                className="group relative whitespace-nowrap text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-bosco/85 transition-colors hover:text-bosco"
              >
                {item.label}
                <span className="absolute -bottom-1.5 left-0 h-px w-0 bg-oro transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
            <div className="relative">
              <button
                type="button"
                onClick={() => setEventsOpen((value) => !value)}
                aria-expanded={eventsOpen}
                className="flex items-center gap-1 whitespace-nowrap text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-bosco/85 transition-colors hover:text-bosco"
              >
                {labels.eventsShort}
                <ChevronDown size={13} aria-hidden="true" />
              </button>
              {eventsOpen ? (
                <div className="absolute left-0 top-full z-50 mt-4 w-60 border border-bosco/10 bg-carta p-2 shadow-media">
                  <Link
                    href={prefix('/bomboniere')}
                    className="block px-3 py-2 text-[0.8125rem] font-semibold text-bosco transition-colors hover:bg-lilla-chiaro/40"
                    onClick={() => setEventsOpen(false)}
                  >
                    {labels.events}
                  </Link>
                  {labels.occasionLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={prefix(item.href)}
                      className="block px-3 py-2 text-[0.8125rem] text-testo-soft transition-colors hover:bg-lilla-chiaro/40 hover:text-bosco"
                      onClick={() => setEventsOpen(false)}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
            {desktopEnd(labels).map((item) => (
              <Link
                key={item.href}
                href={prefix(item.href)}
                className="group relative whitespace-nowrap text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-bosco/85 transition-colors hover:text-bosco"
              >
                {item.label}
                <span className="absolute -bottom-1.5 left-0 h-px w-0 bg-oro transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={labels.search}
              className="flex h-10 w-10 items-center justify-center rounded-full text-bosco transition-colors hover:bg-lilla-chiaro/50"
            >
              <Search size={17} aria-hidden="true" />
            </button>
            <Link
              href={prefix('/preferiti')}
              aria-label={labels.favorites}
              className="hidden h-10 w-10 items-center justify-center rounded-full text-bosco transition-colors hover:bg-lilla-chiaro/50 sm:flex"
            >
              <Heart size={17} aria-hidden="true" />
            </Link>
            <Link
              href={prefix('/account')}
              aria-label={labels.account}
              className="hidden h-10 w-10 items-center justify-center rounded-full text-bosco transition-colors hover:bg-lilla-chiaro/50 sm:flex"
            >
              <User size={17} aria-hidden="true" />
            </Link>
            <LocaleSwitch
              locale={locale}
              label={labels.language}
              otherName={labels.otherLocaleName}
              className="hidden border-l border-bosco/15 pl-3 text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-testo-soft transition-colors hover:text-bosco md:block"
            />
            <Link
              href={prefix('/crea-la-tua-candela')}
              className="bottone bottone-primario hidden !px-5 !py-2.5 !text-[0.6875rem] xl:inline-flex"
            >
              {labels.create}
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={labels.menu}
              aria-expanded={menuOpen}
              aria-controls={panelId}
              className="flex h-10 w-10 items-center justify-center rounded-full text-bosco transition-colors hover:bg-lilla-chiaro/50 xl:hidden"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      <div
        id={panelId}
        className={`fixed inset-0 z-[80] xl:hidden ${menuOpen ? '' : 'pointer-events-none'}`}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <div
          className={`absolute inset-0 bg-notte/50 backdrop-blur-sm transition-opacity duration-300 ${
            menuOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setMenuOpen(false)}
        />
        <div
          role="dialog"
          aria-modal={menuOpen}
          aria-label={labels.menu}
          className={`absolute inset-y-0 right-0 flex w-[min(88vw,23rem)] flex-col bg-avorio shadow-alta transition-transform duration-500 ease-entrata ${
            menuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-bosco/10 px-6 py-4">
            <LogoCompact locale={locale} />
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label={labels.close}
              className="flex h-10 w-10 items-center justify-center rounded-full text-bosco hover:bg-lilla-chiaro/50"
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>
          <nav aria-label={labels.menu} className="flex-1 overflow-y-auto px-6 py-6">
            <ul className="space-y-1">
              {mobileItems(labels).map((item) => (
                <li key={item.href}>
                  <Link
                    href={prefix(item.href)}
                    onClick={() => setMenuOpen(false)}
                    className="block border-b border-bosco/5 py-3 font-titoli text-[1.35rem] text-bosco"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mb-2 mt-7 text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-oro-scuro">
              {labels.occasions}
            </p>
            <ul className="space-y-2">
              {labels.occasionLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={prefix(item.href)}
                    onClick={() => setMenuOpen(false)}
                    className="text-[0.875rem] text-testo-soft"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-8 space-y-2">
              <Link
                href={prefix('/galleria')}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 text-[0.8125rem] uppercase tracking-[0.12em] text-testo-soft"
              >
                {labels.gallery}
              </Link>
              <Link
                href={prefix('/preferiti')}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 text-[0.8125rem] uppercase tracking-[0.12em] text-testo-soft"
              >
                <Heart size={15} aria-hidden="true" /> {labels.favorites}
              </Link>
              <Link
                href={prefix('/account')}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 text-[0.8125rem] uppercase tracking-[0.12em] text-testo-soft"
              >
                <User size={15} aria-hidden="true" /> {labels.account}
              </Link>
            </div>
          </nav>
          <div className="border-t border-bosco/10 p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
            <Link
              href={prefix('/crea-la-tua-candela')}
              onClick={() => setMenuOpen(false)}
              className="bottone bottone-primario w-full"
            >
              {labels.create}
            </Link>
            <Link
              href={prefix('/richiedi-prenotazione')}
              onClick={() => setMenuOpen(false)}
              className="bottone bottone-contorno mt-3 w-full"
            >
              {locale === 'it' ? 'Richiedi prenotazione' : 'Request a booking'}
            </Link>
            <LocaleSwitch
              locale={locale}
              label={labels.language}
              otherName={labels.otherLocaleName}
              className="mt-3 block text-center text-[0.6875rem] uppercase tracking-[0.18em] text-testo-muto"
            />
          </div>
        </div>
      </div>

      {/* Search overlay */}
      {searchOpen ? (
        <div className="fixed inset-0 z-[90] flex items-start justify-center bg-notte/55 p-4 backdrop-blur-sm sm:p-10">
          <div role="dialog" aria-modal="true" aria-label={labels.search} className="w-full max-w-2xl bg-carta p-6 shadow-alta sm:p-10">
            <div className="mb-6 flex items-center justify-between">
              <p className="kicker">{labels.search}</p>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label={labels.close}
                className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-lilla-chiaro/60"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <form action={prefix('/catalogo')} method="get" className="flex flex-col gap-3 sm:flex-row">
              <label className="sr-only" htmlFor="header-search">
                {labels.search}
              </label>
              <input
                ref={searchInput}
                id="header-search"
                name="q"
                type="search"
                placeholder={labels.searchPlaceholder}
                className="campo flex-1"
                autoComplete="off"
              />
              <button type="submit" className="bottone bottone-primario">
                {labels.searchSubmit}
              </button>
            </form>
            <p className="mt-5 text-[0.75rem] leading-relaxed text-testo-muto">{labels.searchHint}</p>
          </div>
        </div>
      ) : null}
    </>
  );
}
