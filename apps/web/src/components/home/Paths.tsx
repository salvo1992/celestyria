import Link from 'next/link';
import { Flower2, Gift, Hand, Layers, Sparkles, Star } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Reveal } from '@/components/ui/Reveal';
import { link } from '@/lib/site';

/** Primary paths, placed directly under the hero so they are easy to find. */
export function HomePaths({ locale }: { locale: Locale }) {
  return (
            <section className="border-t border-bosco/10 bg-carta/60 py-14">
        <div className="contenitore">
          <Reveal>
            <SectionHeading
              kicker={locale === 'it' ? 'Percorsi principali' : 'Main paths'}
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

  );
}
