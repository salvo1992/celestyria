import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import { PageHero } from '@/components/layout/PageHero';
import { ConceptBadge } from '@/components/ui/ConceptBadge';
import { getBlogPosts } from '@/lib/content';
import { absoluteUrl, formatDate, link, resolveLocale } from '@/lib/site';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  return {
    title: t.seo.blogTitle,
    description: t.blog.intro,
    alternates: {
      canonical: absoluteUrl(locale, '/blog'),
      languages: { it: absoluteUrl('it', '/blog'), en: absoluteUrl('en', '/blog') },
    },
  };
}

export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const posts = await getBlogPosts(12);

  return (
    <div className="pb-24">
      <PageHero
        locale={locale}
        breadcrumbLabel={t.blog.title}
        kicker={t.blog.kicker}
        title={t.blog.title}
        intro={t.blog.intro}
        showConcept={false}
      />

      <div className="contenitore mt-12">
        {posts.length === 0 ? (
          <p className="py-16 text-center text-testo-soft">{t.blog.empty}</p>
        ) : (
          <div className="grid gap-12 md:grid-cols-2">
            {posts.map((post) => (
              <article key={post.id} className="group">
                <Link href={link(locale, `/blog/${post.slug}`)} className="block">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-sm bg-avorio-scuro/40">
                    {post.coverImage ? (
                      <Image
                        src={post.coverImage}
                        alt={
                          locale === 'it'
                            ? `${post.titleIt} — concept illustrativo`
                            : `${post.titleEn} — illustrative concept`
                        }
                        fill
                        sizes="(min-width: 768px) 45vw, 100vw"
                        className="object-cover transition-transform duration-[1100ms] group-hover:scale-105"
                      />
                    ) : null}
                    <span className="absolute left-3 top-3">
                      <ConceptBadge locale={locale} compact />
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="text-[0.625rem] uppercase tracking-[0.2em] text-testo-muto">
                      {post.publishedAt ? formatDate(post.publishedAt, locale) : ''} · {post.readingMinutes} {t.blog.readTime}
                    </p>
                    <h2 className="mt-2 font-titoli text-[1.6rem] leading-tight text-bosco group-hover:text-oro-scuro">
                      {locale === 'it' ? post.titleIt : post.titleEn}
                    </h2>
                    <p className="mt-2 line-clamp-3 text-[0.9rem] leading-relaxed text-testo-soft">
                      {locale === 'it' ? post.excerptIt : post.excerptEn}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-bosco">
                      {t.common.readMore} <ArrowRight size={12} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
