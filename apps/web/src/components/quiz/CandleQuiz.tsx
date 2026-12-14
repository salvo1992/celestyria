'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Heart, RotateCcw, Sparkles } from 'lucide-react';
import type { Locale } from '@celestyria/shared-types';
import type { QuizCopy } from '@/content/quiz';
import type { CatalogueProduct } from '@/lib/content';
import { readFavorites, toggleFavorite } from '@/lib/favorites-client';

interface Answers {
  occasion: string;
  style: string;
  color: string;
  use: string;
  budget: string;
}

interface Suggestion {
  product: CatalogueProduct;
  reasons: string[];
  score: number;
}

const EMPTY: Answers = { occasion: '', style: '', color: '', use: '', budget: '' };

function unique(values: string[][]): string[] {
  return [...new Set(values.flat())].filter(Boolean).slice(0, 10);
}

/** Prices are compared only when the catalogue states one: no invented bands. */
function priceOf(product: CatalogueProduct): number | null {
  if (product.priceCents) return product.priceCents;
  if (product.priceFromCents) return product.priceFromCents;
  return null;
}

export function CandleQuiz({ locale, copy }: { locale: Locale; copy: QuizCopy }) {
  const [products, setProducts] = useState<CatalogueProduct[] | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    setFavorites(readFavorites());
    let cancelled = false;
    fetch(`/api/v1/products?perPagina=48&locale=${locale}`)
      .then((response) => response.json())
      .then((payload: { items?: CatalogueProduct[] }) => {
        if (!cancelled) setProducts(payload.items ?? []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const occasions = useMemo(() => unique((products ?? []).map((item) => item.occasions)), [products]);
  const styles = useMemo(() => unique((products ?? []).map((item) => item.styles)), [products]);
  const colors = useMemo(() => unique((products ?? []).map((item) => item.colors)), [products]);

  const optionsFor = (key: keyof Answers): string[] => {
    if (key === 'occasion') return occasions;
    if (key === 'style') return styles;
    if (key === 'color') return colors;
    if (key === 'use') return ['accensione', 'decorativo'];
    return ['basso', 'medio', 'alto'];
  };

  const labelFor = (key: keyof Answers, value: string): string => {
    if (key === 'use') return (copy.useOptions as Record<string, string>)[value] ?? value;
    if (key === 'budget') return (copy.budgetOptions as Record<string, string>)[value] ?? value;
    return value;
  };

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!products || products.length === 0) return [];
    const scored = products.map((product) => {
      let score = 0;
      const reasons: string[] = [];
      if (answers.occasion && product.occasions.some((value) => value === answers.occasion)) {
        score += 3;
        reasons.push(`${copy.questions[0]!.title} ${answers.occasion}`);
      }
      if (answers.style && product.styles.some((value) => value === answers.style)) {
        score += 2;
        reasons.push(answers.style);
      }
      if (answers.color && product.colors.includes(answers.color)) {
        score += 2;
        reasons.push(answers.color);
      }
      if (answers.use === 'decorativo' && (product.decorativeOnly || !product.burnable)) {
        score += 2;
        reasons.push(copy.useOptions.decorativo);
      }
      if (answers.use === 'accensione' && product.burnable && !product.decorativeOnly) {
        score += 2;
        reasons.push(copy.useOptions.accensione);
      }
      if (answers.budget) {
        const price = priceOf(product);
        if (price !== null) {
          const visible = price / 100;
          const fits = answers.budget === 'basso' ? visible <= 30 : answers.budget === 'medio' ? visible > 30 && visible <= 60 : visible > 60;
          if (fits) {
            score += 1;
            reasons.push((copy.budgetOptions as Record<string, string>)[answers.budget] ?? '');
          }
        }
      }
      return { product, reasons: [...new Set(reasons)], score };
    });

    const relevant = scored.filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score);
    return relevant.slice(0, 5);
  }, [answers, copy, products]);

  const currentKey = copy.questions[step]?.key as keyof Answers | undefined;
  const setAnswer = (value: string) => {
    if (!currentKey) return;
    setAnswers((current) => ({ ...current, [currentKey]: current[currentKey] === value ? '' : value }));
  };

  if (products === null) {
    return <p className="py-16 text-center text-[0.875rem] text-testo-soft">{copy.loading}</p>;
  }

  if (step >= copy.questions.length) {
    return (
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-titoli text-[2rem] text-bosco sm:text-[2.4rem]">{copy.resultsTitle}</h2>
            <p className="mt-2 text-[0.875rem] text-testo-soft">{copy.resultsIntro}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setAnswers(EMPTY);
              setStep(0);
            }}
            className="bottone bottone-contorno !py-2 !text-[0.625rem]"
          >
            <RotateCcw size={13} aria-hidden="true" /> {copy.restart}
          </button>
        </div>

        {suggestions.length === 0 ? (
          <div className="mt-8 rounded-sm border border-dashed border-bosco/20 bg-carta/60 p-8 text-center">
            <p className="font-titoli text-[1.4rem] text-bosco">{copy.none}</p>
            <p className="mx-auto mt-2 max-w-md text-[0.875rem] text-testo-soft">{copy.noneBody}</p>
            <Link href={locale === 'it' ? '/catalogo' : '/en/catalogo'} className="bottone bottone-primario mt-5 inline-flex">
              {copy.browse}
            </Link>
          </div>
        ) : (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {suggestions.map(({ product, reasons }) => {
              const name = locale === 'it' ? product.nameIt : product.nameEn;
              const saved = favorites.includes(product.id);
              return (
                <li key={product.id} className="rounded-sm border border-bosco/12 bg-carta p-4">
                  <Link
                    href={`${locale === 'it' ? '' : '/en'}/candela/${product.slug}`}
                    className="relative block aspect-[4/5] overflow-hidden rounded-sm bg-avorio-scuro/40"
                  >
                    {product.media[0] ? (
                      <Image
                        src={product.media[0].url}
                        alt={name}
                        fill
                        sizes="(min-width: 1024px) 30vw, 90vw"
                        className="object-cover"
                      />
                    ) : null}
                  </Link>
                  <p className="mt-3 font-titoli text-[1.2rem] leading-tight text-bosco">{name}</p>
                  {product.decorativeOnly || !product.burnable ? (
                    <p className="text-[0.625rem] uppercase tracking-[0.14em] text-testo-muto">
                      {locale === 'it' ? 'Solo decorativo' : 'Decorative only'}
                    </p>
                  ) : null}
                  {reasons.length > 0 ? (
                    <p className="mt-2 flex items-start gap-1.5 text-[0.75rem] leading-relaxed text-testo-soft">
                      <Sparkles size={12} className="mt-0.5 shrink-0 text-oro-scuro" aria-hidden="true" />
                      <span>
                        <span className="font-semibold text-bosco">{copy.reasons}:</span> {reasons.join(' · ')}
                      </span>
                    </p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={`${locale === 'it' ? '' : '/en'}/candela/${product.slug}`}
                      className="bottone bottone-contorno !px-3 !py-1.5 !text-[0.625rem]"
                    >
                      {copy.open}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setFavorites(toggleFavorite(product.id) ? [...favorites, product.id] : favorites.filter((id) => id !== product.id))}
                      aria-pressed={saved}
                      className={`bottone !px-3 !py-1.5 !text-[0.625rem] ${saved ? 'bottone-primario' : 'bottone-contorno'}`}
                    >
                      <Heart size={12} aria-hidden="true" /> {saved ? copy.saved : copy.save}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <p className="mt-8 text-[0.75rem] leading-relaxed text-testo-muto">{copy.disclaimer}</p>
      </div>
    );
  }

  const question = copy.questions[step]!;
  const options = optionsFor(currentKey!);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between text-[0.625rem] uppercase tracking-[0.18em] text-testo-muto">
        <span>
          {copy.question} {step + 1} {copy.of} {copy.questions.length}
        </span>
      </div>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-bosco/10">
        <div
          className="h-full rounded-full bg-oro transition-all duration-500"
          style={{ width: `${((step + 1) / copy.questions.length) * 100}%` }}
          aria-hidden="true"
        />
      </div>

      <h2 className="mt-8 font-titoli text-[1.9rem] leading-tight text-bosco sm:text-[2.3rem]">{question.title}</h2>
      <p className="mt-2 text-[0.875rem] text-testo-soft">{question.body}</p>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setAnswer('')}
          aria-pressed={!answers[currentKey!]}
          className={`rounded-sm border px-4 py-3 text-left text-[0.8125rem] transition-colors ${
            !answers[currentKey!]
              ? 'border-bosco bg-bosco text-avorio'
              : 'border-bosco/20 bg-carta text-testo-soft hover:border-oro'
          }`}
        >
          {question.anyLabel}
        </button>
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setAnswer(option)}
            aria-pressed={answers[currentKey!] === option}
            className={`rounded-sm border px-4 py-3 text-left text-[0.8125rem] transition-colors ${
              answers[currentKey!] === option
                ? 'border-bosco bg-bosco text-avorio'
                : 'border-bosco/20 bg-carta text-testo-soft hover:border-oro'
            }`}
          >
            {labelFor(currentKey!, option)}
          </button>
        ))}
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setStep((value) => Math.max(0, value - 1))}
          disabled={step === 0}
          className="bottone bottone-contorno !py-2.5 !text-[0.6875rem] disabled:opacity-40"
        >
          <ArrowLeft size={14} aria-hidden="true" /> {copy.back}
        </button>
        <button
          type="button"
          onClick={() => setStep((value) => value + 1)}
          className="bottone bottone-primario !py-2.5 !text-[0.6875rem]"
        >
          {copy.next} <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
