import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getDictionary } from '@celestyria/i18n';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ConceptBadge } from '@/components/ui/ConceptBadge';
import { getBlogPost, getBlogPosts } from '@/lib/content';
import { absoluteUrl, formatDate, link, resolveLocale } from '@/lib/site';


export async function generateStaticParams() {
  try {
    const posts = await getBlogPosts(50);
    return posts.map((post) => ({ slug: post.slug }));
  } catch {
    return [];
  }
}

// No dynamic fallback: only the two locales are generated.
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale = resolveLocale(raw);
  const post = await getBlogPost(slug);
  if (!post) return { title: '404', robots: { index: false } };
  return {
    title: locale === 'it' ? post.titleIt : post.titleEn,
    description: locale === 'it' ? post.excerptIt : post.excerptEn,
    alternates: {
      canonical: absoluteUrl(locale, `/blog/${slug}`),
      languages: { it: absoluteUrl('it', `/blog/${slug}`), en: absoluteUrl('en', `/blog/${slug}`) },
    },
    openGraph: {
      type: 'article',
      title: locale === 'it' ? post.titleIt : post.titleEn,
      description: locale === 'it' ? post.excerptIt : post.excerptEn,
      images: post.coverImage ? [{ url: post.coverImage }] : undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale = resolveLocale(raw);
  const t = getDictionary(locale);
  const post = await getBlogPost(slug);
  if (!post) notFound();

  const title = locale === 'it' ? post.titleIt : post.titleEn;
  const body = locale === 'it' ? post.bodyIt : post.bodyEn;
  const paragraphs = body.split('\n').filter((line) => line.trim().length > 0);

  return (
    <article className="pb-24">
      <header className="border-b border-bosco/10 bg-perla/60">
        <div className="contenitore-stretto py-10">
          <Breadcrumbs
            locale={locale}
            items={[
              { label: t.nav.home, href: link(locale, '/') },
              { label: t.blog.title, href: link(locale, '/blog') },
              { label: title },
            ]}
          />
          <p className="mt-5 text-[0.625rem] uppercase tracking-[0.22em] text-testo-muto">
            {post.publishedAt ? formatDate(post.publishedAt, locale) : ''} · {post.readingMinutes} {t.blog.readTime}
          </p>
          <h1 className="mt-3 font-titoli text-[2.1rem] leading-[1.08] text-bosco sm:text-[2.9rem]">{title}</h1>
          <p className="mt-4 text-[1rem] leading-relaxed text-testo-soft">{locale === 'it' ? post.excerptIt : post.excerptEn}</p>
        </div>
      </header>

      {post.coverImage ? (
        <div className="contenitore-stretto mt-8">
          <div className="relative aspect-[16/9] overflow-hidden rounded-sm">
            <Image
              src={post.coverImage}
              alt={`${title} — ${locale === 'it' ? 'concept illustrativo' : 'illustrative concept'}`}
              fill
              priority
              sizes="(min-width: 1024px) 900px, 100vw"
              className="object-cover"
            />
            <span className="absolute left-3 top-3">
              <ConceptBadge locale={locale} />
            </span>
          </div>
        </div>
      ) : null}

      <div className="contenitore-stretto">
        <div className="prosa mt-10">
          {paragraphs.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>

        <div className="mt-12 flex items-center justify-between border-t border-bosco/10 pt-6">
          <Link href={link(locale, '/blog')} className="bottone-testo">
            <ArrowLeft size={13} aria-hidden="true" /> {t.blog.back}
          </Link>
          <Link href={link(locale, '/contatti')} className="bottone bottone-contorno !py-2.5 !text-[0.6875rem]">
            {t.cta.info}
          </Link>
        </div>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: title,
            description: locale === 'it' ? post.excerptIt : post.excerptEn,
            datePublished: post.publishedAt?.toISOString(),
            dateModified: post.updatedAt?.toISOString(),
            image: post.coverImage ? absoluteUrl(locale, post.coverImage) : undefined,
            author: { '@type': 'Organization', name: 'CELESTYRIA' },
            publisher: { '@type': 'Organization', name: 'CELESTYRIA' },
            inLanguage: locale,
          }),
        }}
      />
    </article>
  );
}
