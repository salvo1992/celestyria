import type { MetadataRoute } from 'next';
import { appUrl } from '@/lib/site';
import { getBlogPosts, getCollections } from '@/lib/content';
import { db } from '@/lib/db';
import { products } from '@celestyria/database/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

const staticPaths = [
  '/',
  '/collezioni',
  '/catalogo',
  '/crea-la-tua-candela',
  '/laboratorio-3d',
  '/bomboniere',
  '/matrimoni',
  '/cerimonie',
  '/regali-aziendali',
  '/occasioni-speciali',
  '/promozioni',
  '/galleria',
  '/chi-siamo',
  '/come-lavoriamo',
  '/blog',
  '/faq',
  '/contatti',
  '/richiedi-preventivo',
  '/richiedi-prenotazione',
  '/privacy-policy',
  '/cookie-policy',
  '/termini-e-condizioni',
  '/sicurezza-e-utilizzo',
  '/eliminazione-account',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const now = new Date();

  let collections: Array<{ slug: string }> = [];
  let posts: Array<{ slug: string; updatedAt: Date }> = [];
  let productRows: Array<{ slug: string; updatedAt: Date }> = [];

  try {
    const [collectionRows, blogRows, productResults] = await Promise.all([
      getCollections(),
      getBlogPosts(100),
      db.select({ slug: products.slug, updatedAt: products.updatedAt }).from(products).where(eq(products.published, true)),
    ]);
    collections = collectionRows;
    posts = blogRows.map((post) => ({ slug: post.slug, updatedAt: post.updatedAt }));
    productRows = productResults;
  } catch {
    // Sitemap still returns static routes if the database is unreachable.
  }

  const entries: MetadataRoute.Sitemap = [];
  for (const [locale, prefix] of [
    ['it', ''],
    ['en', '/en'],
  ] as const) {
    for (const path of staticPaths) {
      entries.push({
        url: `${base}${prefix}${path === '/' ? '' : path}`,
        lastModified: now,
        changeFrequency: path === '/' ? 'weekly' : 'monthly',
        priority: path === '/' ? 1 : 0.7,
        alternates: {
          languages: {
            it: `${base}${path === '/' ? '' : path}`,
            en: `${base}/en${path === '/' ? '' : path}`,
          },
        },
      });
    }
    for (const collection of collections) {
      entries.push({ url: `${base}${prefix}/collezioni/${collection.slug}`, lastModified: now, priority: 0.6 });
    }
    for (const product of productRows) {
      entries.push({ url: `${base}${prefix}/candela/${product.slug}`, lastModified: product.updatedAt, priority: 0.7 });
    }
    for (const post of posts) {
      entries.push({ url: `${base}${prefix}/blog/${post.slug}`, lastModified: post.updatedAt, priority: 0.5 });
    }
    void locale;
  }
  return entries;
}
