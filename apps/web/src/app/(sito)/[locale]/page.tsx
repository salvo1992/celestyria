import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Flower2, Gift, Hand, Layers, Sparkles, Star } from 'lucide-react';
import type { Metadata } from 'next';
import { getDictionary } from '@celestyria/i18n';
import type { Locale } from '@celestyria/shared-types';
import { Hero } from '@/components/home/Hero';
import { ProductCard } from '@/components/catalog/ProductCard';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { LogoMaster } from '@/components/brand/Logo';
import { ConceptBadge } from '@/components/ui/ConceptBadge';
import {
  getBlogPosts,
  getCmsSections,
  getCollections,
  getFeaturedProducts,
  getGalleryImages,
  getNewProducts,
} from '@/lib/content';
import { absoluteUrl, link, resolveLocale } from '@/lib/site';
import { seasonLabel } from '@/lib/season';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.seo.homeTitle,
    description: t.seo.homeDescription,
    alternates: {
      canonical: absoluteUrl(locale, '/'),
      languages: { it: absoluteUrl('it', '/'), en: absoluteUrl('en', '/'), 'x-default': absoluteUrl('it', '/') },
    },
  };
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);

  const [sections, collections, newProducts, featured, gallery, posts] = await Promise.all([
    getCmsSections('home'),
    getCollections(),
    getNewProducts(3),
    getFeaturedProducts(4),
    getGalleryImages(),
    getBlogPosts(3),
  ]);

  const section = (key: string) => sections.find((item) => item.key === key);
  const hero = section('hero');
  const loc = (it: string | null | undefined, en: string | null | undefined) =>
    locale === 'it' ? it ?? en ?? '' : en ?? it ?? '';

  const displayCollections = collections.slice(0, 7);
  const galleryStrip = gallery.slice(0, 6);

  return (
    <>
      <Hero
        locale={locale}
        kicker={loc(hero?.kickerIt, hero?.kickerEn) || t.home.heroKicker}
        title={loc(hero?.titleIt, hero?.titleEn) || t.home.heroTitle}
        subtitle={loc(hero?.bodyIt, hero?.bodyEn) || t.home.heroSubtitle}
        ctaPrimary={loc(hero?.ctaLabelIt, hero?.ctaLabelEn) || t.cta.create}
        ctaPrimaryHref={hero?.ctaHref || '/crea-la-tua-candela'}
      />

      {/* Values strip */}
      <section aria-label={t.home.craftKicker} className="border-b border-bosco/10 bg-avorio">
        <div className="contenitore grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Hand, label: locale === 'it' ? 'Fatto a mano in atelier' : 'Handmade in the atelier' },
            { icon: Layers, label: locale === 'it' ? 'Laboratorio 3D per forme nuove' : '3D lab for new shapes' },
            { icon: Flower2, label: locale === 'it' ? 'Cere vegetali selezionate' : 'Selected plant waxes' },
            { icon: Gift, label: locale === 'it' ? 'Confezioni su misura' : 'Bespoke packaging' },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-3 text-[0.75rem] uppercase tracking-[0.12em] text-testo-soft">
              <item.icon size={18} className="shrink-0 text-oro-scuro" aria-hidden="true" />
              {item.label}
            </div>
          ))}
        </div>
      </section>

      {/* Collections */}
      <section className="contenitore py-20 lg:py-28">
        <Reveal>
          <SectionHeading
            kicker={loc(section('collezioni')?.kickerIt, section('collezioni')?.kickerEn) || t.home.collectionsKicker}
            title={loc(section('collezioni')?.titleIt, section('collezioni')?.titleEn) || t.home.collectionsTitle}
            body={loc(section('collezioni')?.bodyIt, section('collezioni')?.bodyEn) || t.home.collectionsBody}
            action={
              <Link href={link(locale, '/collezioni')} className="bottone-testo">
                {t.cta.viewAll} <ArrowRight size={14} aria-hidden="true" />
              </Link>
            }
          />
        </Reveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
          {displayCollections.map((collection, index) => {
            const isLead = index === 0;
            return (
              <Reveal
                key={collection.id}
                delay={index * 60}
                className={
                  isLead
                    ? 'sm:col-span-2 lg:row-span-2'
                    : index === 3
                      ? 'lg:col-span-2'
                      : ''
                }
              >
                <Link
                  href={link(locale, `/collezioni/${collection.slug}`)}
                  className="group relative block h-full overflow-hidden rounded-sm bg-bosco"
                >
                  <div
                    className={`relative ${isLead ? 'aspect-[4/5] lg:aspect-auto lg:h-full' : 'aspect-[4/3] lg:aspect-auto lg:h-full'}`}
                  >
                    {collection.heroImage ? (
                      <Image
                        src={collection.heroImage}
                        alt={
                          locale === 'it'
                            ? `Collezione ${collection.nameIt} — concept illustrativo`
                            : `Collection ${collection.nameEn} — illustrative concept`
                        }
                        fill
                        sizes={isLead ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'}
                        className="object-cover transition-transform duration-[1200ms] ease-entrata group-hover:scale-105"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-notte/85 via-notte/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                      <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.28em] text-oro">
                        {seasonLabel(collection.season, locale) ?? t.nav.collections}
                      </p>
                      <h3 className={`mt-2 font-titoli text-avorio ${isLead ? 'text-[1.9rem] sm:text-[2.4rem]' : 'text-[1.35rem]'}`}>
                        {locale === 'it' ? collection.nameIt : collection.nameEn}
                      </h3>
                      <p className={`mt-1 text-avorio/70 ${isLead ? 'text-[0.875rem]' : 'text-[0.75rem]'}`}>
                        {locale === 'it' ? collection.taglineIt : collection.taglineEn}
                      </p>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-avorio/80 transition-colors group-hover:text-oro">
                        {t.cta.viewCollection} <ArrowRight size={12} aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* New creations */}
      <section className="border-y border-bosco/10 bg-perla/60 py-20 lg:py-24">
        <div className="contenitore">
          <Reveal>
            <SectionHeading
              kicker={t.home.newKicker}
              title={t.home.newTitle}
              body={t.home.newBody}
              action={
                <Link href={link(locale, '/catalogo')} className="bottone-testo">
                  {t.cta.viewAll} <ArrowRight size={14} aria-hidden="true" />
                </Link>
              }
            />
          </Reveal>
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {newProducts.map((product, index) => (
              <Reveal key={product.id} delay={index * 80}>
                <ProductCard product={product} locale={locale} />
              </Reveal>
            ))}
          </div>
          <p className="mt-8 text-[0.75rem] text-testo-muto">{t.catalog.conceptNotice}</p>
        </div>
      </section>

      {/* Craft */}
      <section className="contenitore grid items-center gap-12 py-20 lg:grid-cols-2 lg:gap-20 lg:py-28">
        <Reveal className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-sm">
            <Image
              src="/media/peonie-candela.jpg"
              alt={locale === 'it' ? 'Concept: candela floreale con petali modellati a mano' : 'Concept: floral candle with hand-shaped petals'}
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover"
            />
            <div className="absolute left-4 top-4">
              <ConceptBadge locale={locale} />
            </div>
          </div>
          <div className="absolute -bottom-6 -right-3 hidden w-44 rotate-2 border border-oro/30 bg-carta p-4 shadow-media sm:block lg:-right-6">
            <LogoMaster variant="avorio" width={150} />
            <p className="mt-2 text-center font-calligrafico text-[0.9rem] text-[#88709E]">
              {locale === 'it' ? 'fatto a mano' : 'handmade'}
            </p>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <SectionHeading
            kicker={loc(section('artigianato')?.kickerIt, section('artigianato')?.kickerEn) || t.home.craftKicker}
            title={loc(section('artigianato')?.titleIt, section('artigianato')?.titleEn) || t.home.craftTitle}
            body={loc(section('artigianato')?.bodyIt, section('artigianato')?.bodyEn) || t.home.craftBody}
          />
          <ol className="mt-8 space-y-5">
            {[
              {
                title: locale === 'it' ? 'Studio della forma' : 'Shape study',
                body:
                  locale === 'it'
                    ? 'Disegni, riferimenti e vincoli tecnici: prima di colare, capiamo cosa è possibile.'
                    : 'Drawings, references and technical constraints: before pouring, we understand what is possible.',
              },
              {
                title: locale === 'it' ? 'Colata' : 'Pouring',
                body:
                  locale === 'it'
                    ? 'Cera, colore e profumo in piccoli lotti, con pause controllate tra gli strati.'
                    : 'Wax, colour and fragrance in small batches, with controlled pauses between layers.',
              },
              {
                title: locale === 'it' ? 'Rifinitura' : 'Finishing',
                body:
                  locale === 'it'
                    ? 'Bordi, superfici e dettagli controllati uno per uno, prima della confezione.'
                    : 'Edges, surfaces and details checked one by one, before packaging.',
              },
            ].map((step, index) => (
              <li key={step.title} className="flex gap-4 border-b border-bosco/10 pb-5 last:border-0">
                <span className="font-titoli text-[1.6rem] leading-none text-oro/70">0{index + 1}</span>
                <div>
                  <p className="font-titoli text-[1.15rem] text-bosco">{step.title}</p>
                  <p className="mt-1 text-[0.875rem] leading-relaxed text-testo-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href={link(locale, '/come-lavoriamo')} className="bottone-testo mt-8">
            {t.nav.how} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </Reveal>
      </section>

      {/* Personalisation band */}
      <section className="relative overflow-hidden bg-lilla-chiaro/70">
        <div className="contenitore grid items-center gap-10 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <Reveal>
            <p className="sopratitolo">{t.home.personalizeKicker}</p>
            <h2 className="font-titoli text-[2rem] leading-[1.1] text-bosco sm:text-[2.7rem]">
              {t.home.personalizeTitle}
            </h2>
            <p className="mt-4 max-w-lg text-[0.975rem] leading-[1.8] text-testo-soft">
              {t.home.personalizeBody}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href={link(locale, '/crea-la-tua-candela')} className="bottone bottone-primario">
                {t.cta.create}
              </Link>
              <Link href={link(locale, '/richiedi-preventivo')} className="bottone bottone-contorno">
                {t.cta.quote}
              </Link>
            </div>
          </Reveal>
          <Reveal delay={100} className="relative">
            <div className="relative aspect-[5/4] overflow-hidden rounded-sm shadow-media">
              <Image
                src="/media/nomi-personalizzati.jpg"
                alt={locale === 'it' ? 'Concept: candela con iniziali incise e dettaglio oro' : 'Concept: candle with engraved initials and gold detail'}
                fill
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="object-cover"
              />
              <div className="absolute right-3 top-3">
                <ConceptBadge locale={locale} />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 3D lab */}
      <section className="relative isolate overflow-hidden bg-notte py-20 text-avorio lg:py-28">
        <Image
          src="/media/lab-atelier.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-25"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-notte via-notte/85 to-notte/40" aria-hidden="true" />
        <div className="contenitore relative grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <SectionHeading
              tone="chiaro"
              kicker={t.home.labKicker}
              title={t.home.labTitle}
              body={t.home.labBody}
            />
            <ul className="mt-7 space-y-3">
              {t.lab.claims.slice(0, 4).map((claim) => (
                <li key={claim} className="flex items-center gap-3 text-[0.875rem] text-avorio/80">
                  <Star size={13} className="shrink-0 text-oro" aria-hidden="true" />
                  {claim}
                </li>
              ))}
            </ul>
            <Link href={link(locale, '/laboratorio-3d')} className="bottone bottone-chiaro mt-8">
              {t.home.labKicker} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </Reveal>
          <Reveal delay={120} className="grid grid-cols-2 gap-3">
            {['stampi-3d.jpg', 'dettaglio-stoppino.jpg', 'fiamma-macro.jpg', 'scultura-cera.jpg'].map((image, index) => (
              <div key={image} className={`relative overflow-hidden rounded-sm ${index % 3 === 0 ? 'aspect-[4/5]' : 'aspect-square'}`}>
                <Image
                  src={`/media/${image}`}
                  alt={
                    locale === 'it'
                      ? 'Concept illustrativo dal laboratorio e dalla lavorazione della cera'
                      : 'Illustrative concept from the lab and wax processing'
                  }
                  fill
                  sizes="(min-width: 1024px) 22vw, 45vw"
                  className="object-cover"
                />
              </div>
            ))}
          </Reveal>
        </div>
        <p className="contenitore relative mt-10 text-[0.75rem] text-avorio/55">{t.lab.disclaimer}</p>
      </section>

      {/* Gifts & events */}
      <section className="contenitore py-20 lg:py-24">
        <div className="grid gap-4 md:grid-cols-2">
          {[
            {
              image: 'bomboniere-set.jpg',
              kicker: t.home.giftsKicker,
              title: t.home.giftsTitle,
              body: t.home.giftsBody,
              href: '/regali-aziendali',
              cta: t.cta.info,
            },
            {
              image: 'matrimonio-tavola.jpg',
              kicker: t.home.eventsKicker,
              title: t.home.eventsTitle,
              body: t.home.eventsBody,
              href: '/occasioni-speciali',
              cta: t.cta.inspire,
            },
          ].map((tile, index) => (
            <Reveal key={tile.title} delay={index * 100}>
              <Link href={link(locale, tile.href)} className="group relative block overflow-hidden rounded-sm">
                <div className="relative aspect-[4/3]">
                  <Image
                    src={`/media/${tile.image}`}
                    alt={`${tile.title} — ${locale === 'it' ? 'concept illustrativo' : 'illustrative concept'}`}
                    fill
                    sizes="(min-width: 768px) 45vw, 100vw"
                    className="object-cover transition-transform duration-[1200ms] group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-notte/90 via-notte/30 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                    <p className="text-[0.5625rem] font-semibold uppercase tracking-[0.28em] text-oro">{tile.kicker}</p>
                    <h3 className="mt-2 font-titoli text-[1.75rem] text-avorio sm:text-[2.1rem]">{tile.title}</h3>
                    <p className="mt-2 max-w-sm text-[0.8125rem] leading-relaxed text-avorio/75">{tile.body}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-avorio/85 group-hover:text-oro">
                      {tile.cta} <ArrowRight size={12} aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Editorial paths: the new public experiences, grouped in one band. */}
      <section className="border-t border-bosco/10 bg-carta/60 py-14">
        <div className="contenitore">
          <Reveal>
            <SectionHeading
              kicker={locale === 'it' ? 'Percorsi' : 'Paths'}
              title={locale === 'it' ? 'Da dove cominciare' : 'Where to start'}
              body={
                locale === 'it'
                  ? 'Sei percorsi brevi per orientarsi: il quiz, il giardino delle fragranze, il laboratorio, le cerimonie, i regali e la tua lista.'
                  : 'Six short paths to find your way: the quiz, the garden of fragrances, the lab, ceremonies, gifts and your list.'
              }
            />
          </Reveal>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                href: '/quiz',
                icon: Sparkles,
                title: locale === 'it' ? 'Trova la tua candela' : 'Find your candle',
                body:
                  locale === 'it'
                    ? 'Cinque domande, proposte dal catalogo reale.'
                    : 'Five questions, suggestions from the real catalogue.',
              },
              {
                href: '/fragranze',
                icon: Flower2,
                title: locale === 'it' ? 'Il giardino delle fragranze' : 'The garden of fragrances',
                body:
                  locale === 'it'
                    ? 'Sette famiglie olfattive, collegate alle creazioni.'
                    : 'Seven fragrance families, linked to the creations.',
              },
              {
                href: '/matrimoni',
                icon: Star,
                title: locale === 'it' ? 'Wedding Studio' : 'Wedding Studio',
                body:
                  locale === 'it'
                    ? 'Evento, palette, confezioni e dediche.'
                    : 'Event, palette, packaging and dedications.',
              },
              {
                href: '/bomboniere',
                icon: Gift,
                title: locale === 'it' ? 'Gift Experience' : 'Gift Experience',
                body:
                  locale === 'it'
                    ? 'Composizioni regalo con più creazioni.'
                    : 'Gift sets with several creations.',
              },
              {
                href: '/preferiti',
                icon: Hand,
                title: locale === 'it' ? 'Lista delle Meraviglie' : 'Wish List',
                body:
                  locale === 'it'
                    ? 'Salva, scegli le quantità, invia una richiesta.'
                    : 'Save, choose quantities, send one request.',
              },
              {
                href: '/laboratorio-3d',
                icon: Layers,
                title: locale === 'it' ? 'Laboratorio 3D' : '3D lab',
                body:
                  locale === 'it'
                    ? 'Come nasce una forma nuova, passo per passo.'
                    : 'How a new shape is born, step by step.',
              },
            ].map((path, index) => (
              <Reveal key={path.href} delay={index * 50}>
                <Link
                  href={link(locale, path.href)}
                  className="group flex h-full items-start gap-3 rounded-sm border border-bosco/12 bg-avorio p-4 transition-colors hover:border-oro"
                >
                  <path.icon size={16} className="mt-0.5 shrink-0 text-oro-scuro" aria-hidden="true" />
                  <span>
                    <span className="block font-titoli text-[1.15rem] leading-tight text-bosco">{path.title}</span>
                    <span className="mt-1 block text-[0.8125rem] leading-relaxed text-testo-soft">{path.body}</span>
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery strip */}
      <section className="border-y border-bosco/10 bg-carta/70 py-16">
        <div className="contenitore flex flex-wrap items-end justify-between gap-4">
          <SectionHeading kicker={t.home.galleryKicker} title={t.home.galleryTitle} body={t.home.galleryBody} />
          <Link href={link(locale, '/galleria')} className="bottone-testo">
            {t.cta.discover} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="contenitore mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {galleryStrip.map((image, index) => (
            <Reveal key={image.id} delay={index * 50}>
              <div className="group relative aspect-[3/4] overflow-hidden rounded-sm bg-avorio-scuro/40">
                <Image
                  src={image.url}
                  alt={locale === 'it' ? image.altIt ?? 'Concept illustrativo' : image.altEn ?? 'Illustrative concept'}
                  fill
                  sizes="(min-width: 1024px) 16vw, 45vw"
                  className="object-cover transition-transform duration-[900ms] group-hover:scale-110"
                />
                {image.isAiConcept ? (
                  <span className="absolute bottom-2 left-2 rounded-full bg-notte/70 px-2 py-0.5 text-[0.5rem] font-semibold uppercase tracking-[0.14em] text-avorio/90">
                    {t.common.conceptShort}
                  </span>
                ) : null}
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Process + featured */}
      <section className="contenitore grid gap-14 py-20 lg:grid-cols-[0.9fr_1.1fr] lg:py-28">
        <Reveal>
          <SectionHeading kicker={t.home.processKicker} title={t.home.processTitle} body={t.home.processBody} />
          <ol className="mt-8 space-y-4">
            {t.how.steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-oro/40 font-titoli text-[0.85rem] text-oro-scuro">
                  {index + 1}
                </span>
                <div>
                  <p className="font-titoli text-[1.1rem] text-bosco">{step.title}</p>
                  <p className="text-[0.8125rem] leading-relaxed text-testo-soft">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href={link(locale, '/come-lavoriamo')} className="bottone-testo mt-8">
            {t.nav.how} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </Reveal>

        <div className="grid gap-8 sm:grid-cols-2">
          {featured.map((product, index) => (
            <Reveal key={product.id} delay={index * 70}>
              <ProductCard product={product} locale={locale} sizes="(min-width: 1024px) 26vw, 45vw" />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Appointment + contact. The newsletter lives once, in the footer. */}
      <section className="contenitore grid gap-10 py-20 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <Reveal className="scheda flex flex-col justify-center p-7 sm:p-10">
          <p className="sopratitolo">{t.home.personalizeKicker}</p>
          <h2 className="font-titoli text-[1.95rem] text-bosco sm:text-[2.3rem]">
            {locale === 'it' ? 'Un appuntamento in atelier' : 'A visit at the atelier'}
          </h2>
          <p className="mt-3 text-[0.875rem] leading-relaxed text-testo-soft">
            {locale === 'it'
              ? 'Fissa un appuntamento in atelier o chiedi la disponibilità di una creazione. Ti rispondiamo con tempi e modi chiari, senza impegno.'
              : 'Book a visit at the atelier or ask about the availability of a creation. We reply with clear times and terms, with no obligation.'}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href={link(locale, '/richiedi-prenotazione')} className="bottone bottone-primario">
              {locale === 'it' ? 'Richiedi prenotazione' : 'Request a booking'}
            </Link>
            <Link href={link(locale, '/contatti')} className="bottone bottone-contorno">
              {t.cta.info}
            </Link>
          </div>
        </Reveal>

        <Reveal delay={100} className="flex flex-col justify-center">
          <p className="sopratitolo">{t.home.contactKicker}</p>
          <h2 className="font-titoli text-[1.95rem] text-bosco sm:text-[2.3rem]">{t.home.contactTitle}</h2>
          <p className="mt-3 max-w-md text-[0.875rem] leading-relaxed text-testo-soft">{t.home.contactBody}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href={link(locale, '/contatti')} className="bottone bottone-primario">
              {t.cta.info}
            </Link>
            <Link href={link(locale, '/richiedi-preventivo')} className="bottone bottone-contorno">
              {t.cta.quote}
            </Link>
          </div>

          <div className="mt-10 space-y-3">
            {posts.slice(0, 2).map((post) => (
              <Link
                key={post.id}
                href={link(locale, `/blog/${post.slug}`)}
                className="group flex items-start justify-between gap-4 border-b border-bosco/10 pb-3"
              >
                <span>
                  <span className="block font-titoli text-[1.05rem] text-bosco group-hover:text-oro-scuro">
                    {locale === 'it' ? post.titleIt : post.titleEn}
                  </span>
                  <span className="mt-0.5 block text-[0.75rem] text-testo-muto">
                    {post.readingMinutes} {t.blog.readTime}
                  </span>
                </span>
                <ArrowRight size={15} className="mt-1 shrink-0 text-oro" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </Reveal>
      </section>
    </>
  );
}
