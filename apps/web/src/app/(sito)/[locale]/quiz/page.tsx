import type { Metadata } from 'next';
import { PageHero } from '@/components/layout/PageHero';
import { CandleQuiz } from '@/components/quiz/CandleQuiz';
import { quizCopy } from '@/content/quiz';
import { absoluteUrl, resolveLocale } from '@/lib/site';

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = quizCopy(locale);
  return {
    title: copy.title,
    description: copy.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/quiz'),
      languages: { it: absoluteUrl('it', '/quiz'), en: absoluteUrl('en', '/quiz') },
    },
  };
}

export default async function QuizPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const copy = quizCopy(locale);

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={copy.title}
        kicker={copy.kicker}
        title={copy.title}
        intro={copy.intro}
        showConcept={false}
      />
      <div className="contenitore mt-12">
        <CandleQuiz locale={locale} copy={copy} />
      </div>
    </div>
  );
}
