import { and, asc, count, desc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import {
  appSettings,
  blogPosts,
  categories,
  cmsSections,
  collections,
  faqs,
  mediaAssets,
  productMedia,
  products,
  promotions,
} from '@celestyria/database/schema';
import type { Category, Collection, Locale, Product, ProductMedia } from '@celestyria/shared-types';
import { db } from './db';
import { seasonRank } from './season';

const productColumns = {
  id: products.id,
  slug: products.slug,
  nameIt: products.nameIt,
  nameEn: products.nameEn,
  shortIt: products.shortIt,
  shortEn: products.shortEn,
  emotionalIt: products.emotionalIt,
  emotionalEn: products.emotionalEn,
  technicalIt: products.technicalIt,
  technicalEn: products.technicalEn,
  categorySlug: categories.slug,
  categoryIt: categories.nameIt,
  categoryEn: categories.nameEn,
  collectionSlug: collections.slug,
  collectionIt: collections.nameIt,
  collectionEn: collections.nameEn,
  priceMode: products.priceMode,
  priceCents: products.priceCents,
  priceFromCents: products.priceFromCents,
  priceToCents: products.priceToCents,
  materials: products.materials,
  fragrances: products.fragrances,
  colors: products.colors,
  sizes: products.sizes,
  occasions: products.occasions,
  styles: products.styles,
  dimensionsLabel: products.dimensionsLabel,
  weightLabel: products.weightLabel,
  leadTimeLabel: products.leadTimeLabel,
  customizable: products.customizable,
  decorativeOnly: products.decorativeOnly,
  burnable: products.burnable,
  isConcept: products.isConcept,
  isNew: products.isNew,
  isFeatured: products.isFeatured,
  published: products.published,
} as const;

type ProductRow = {
  id: string;
  slug: string;
  nameIt: string;
  nameEn: string;
  shortIt: string;
  shortEn: string;
  emotionalIt: string | null;
  emotionalEn: string | null;
  technicalIt: string | null;
  technicalEn: string | null;
  categorySlug: string | null;
  categoryIt: string | null;
  categoryEn: string | null;
  collectionSlug: string | null;
  collectionIt: string | null;
  collectionEn: string | null;
  priceMode: 'nascosto' | 'fascia' | 'indicativo';
  priceCents: number | null;
  priceFromCents: number | null;
  priceToCents: number | null;
  materials: string[];
  fragrances: string[];
  colors: string[];
  sizes: string[];
  occasions: string[];
  styles: string[];
  dimensionsLabel: string | null;
  weightLabel: string | null;
  leadTimeLabel: string | null;
  customizable: boolean;
  decorativeOnly: boolean;
  burnable: boolean;
  isConcept: boolean;
  isNew: boolean;
  isFeatured: boolean;
  published: boolean;
};

export type CatalogueProduct = Product & {
  categoryNameIt: string | null;
  categoryNameEn: string | null;
  collectionNameIt: string | null;
  collectionNameEn: string | null;
  dimensionsLabel: string | null;
  weightLabel: string | null;
  leadTimeLabel: string | null;
};

async function mediaFor(productIds: string[]): Promise<Map<string, ProductMedia[]>> {
  const map = new Map<string, ProductMedia[]>();
  if (productIds.length === 0) return map;
  const rows = await db
    .select()
    .from(productMedia)
    .where(inArray(productMedia.productId, productIds))
    .orderBy(asc(productMedia.position));
  for (const row of rows) {
    const list = map.get(row.productId) ?? [];
    list.push({
      id: row.id,
      url: row.url,
      altIt: row.altIt,
      altEn: row.altEn,
      width: row.width,
      height: row.height,
      isConcept: row.isConcept,
      position: row.position,
    });
    map.set(row.productId, list);
  }
  return map;
}

function toProduct(row: ProductRow, media: ProductMedia[]): CatalogueProduct {
  return {
    id: row.id,
    slug: row.slug,
    nameIt: row.nameIt,
    nameEn: row.nameEn,
    shortIt: row.shortIt,
    shortEn: row.shortEn,
    emotionalIt: row.emotionalIt,
    emotionalEn: row.emotionalEn,
    technicalIt: row.technicalIt,
    technicalEn: row.technicalEn,
    categorySlug: row.categorySlug ?? '',
    collectionSlug: row.collectionSlug ?? null,
    priceMode: row.priceMode,
    priceCents: row.priceCents,
    priceFromCents: row.priceFromCents,
    priceToCents: row.priceToCents,
    materials: row.materials ?? [],
    fragrance: row.fragrances ?? [],
    colors: row.colors ?? [],
    sizes: row.sizes ?? [],
    occasions: row.occasions ?? [],
    styles: row.styles ?? [],
    customizable: row.customizable,
    decorativeOnly: row.decorativeOnly,
    burnable: row.burnable,
    leadTimeDays: row.leadTimeLabel,
    isConcept: row.isConcept,
    isNew: row.isNew,
    isFeatured: row.isFeatured,
    published: row.published,
    media,
    categoryNameIt: row.categoryIt,
    categoryNameEn: row.categoryEn,
    collectionNameIt: row.collectionIt,
    collectionNameEn: row.collectionEn,
    dimensionsLabel: row.dimensionsLabel,
    weightLabel: row.weightLabel,
    leadTimeLabel: row.leadTimeLabel,
  };
}

async function hydrate(rows: ProductRow[]): Promise<CatalogueProduct[]> {
  const media = await mediaFor(rows.map((row) => row.id));
  return rows.map((row) => toProduct(row, media.get(row.id) ?? []));
}

function productQuery() {
  return db
    .select(productColumns)
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(collections, eq(products.collectionId, collections.id));
}

export interface CatalogueFilters {
  q?: string;
  categoria?: string;
  collezione?: string;
  colore?: string;
  dimensione?: string;
  materiale?: string;
  occasione?: string;
  profumazione?: string;
  stile?: string;
  personalizzabile?: 'si' | 'no';
  uso?: 'accensione' | 'decorativo';
  ordina?: 'novita' | 'nome' | 'nome-desc';
  pagina?: number;
  perPagina?: number;
}

export async function getCatalogue(filters: CatalogueFilters, locale: Locale) {
  const page = Math.max(1, filters.pagina ?? 1);
  const perPage = Math.min(48, Math.max(1, filters.perPagina ?? 12));
  const conditions: SQL[] = [eq(products.published, true)];

  if (filters.q) {
    const term = `%${filters.q.trim()}%`;
    const search = or(
      ilike(products.nameIt, term),
      ilike(products.nameEn, term),
      ilike(products.shortIt, term),
      ilike(products.shortEn, term),
      sql`${products.occasions}::text ILIKE ${term}`,
      sql`${products.styles}::text ILIKE ${term}`,
    );
    if (search) conditions.push(search);
  }
  if (filters.categoria) conditions.push(eq(categories.slug, filters.categoria));
  if (filters.collezione) conditions.push(eq(collections.slug, filters.collezione));
  if (filters.materiale) conditions.push(sql`${products.materials}::jsonb @> ${JSON.stringify([filters.materiale])}::jsonb`);
  if (filters.colore) conditions.push(sql`${products.colors}::jsonb @> ${JSON.stringify([filters.colore])}::jsonb`);
  if (filters.profumazione) conditions.push(sql`${products.fragrances}::jsonb @> ${JSON.stringify([filters.profumazione])}::jsonb`);
  if (filters.occasione) conditions.push(sql`${products.occasions}::jsonb @> ${JSON.stringify([filters.occasione])}::jsonb`);
  if (filters.stile) conditions.push(sql`${products.styles}::jsonb @> ${JSON.stringify([filters.stile])}::jsonb`);
  if (filters.dimensione) conditions.push(sql`${products.sizes}::jsonb @> ${JSON.stringify([filters.dimensione])}::jsonb`);
  if (filters.personalizzabile) conditions.push(eq(products.customizable, filters.personalizzabile === 'si'));
  if (filters.uso === 'decorativo') conditions.push(eq(products.decorativeOnly, true));
  if (filters.uso === 'accensione') conditions.push(eq(products.burnable, true));

  const where = and(...conditions);
  const orderBy =
    filters.ordina === 'nome'
      ? asc(locale === 'it' ? products.nameIt : products.nameEn)
      : filters.ordina === 'nome-desc'
        ? desc(locale === 'it' ? products.nameIt : products.nameEn)
        : desc(products.publishedAt);

  const rows = (await productQuery()
    .where(where)
    .orderBy(orderBy)
    .limit(perPage)
    .offset((page - 1) * perPage)) as ProductRow[];

  const totalRows = await db
    .select({ value: count() })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(collections, eq(products.collectionId, collections.id))
    .where(where);
  const total = Number(totalRows[0]?.value ?? 0);

  return {
    items: await hydrate(rows),
    total,
    page,
    perPage,
    pages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getFilterFacets() {
  const rows = await db.select().from(products).where(eq(products.published, true));
  const unique = (values: string[][]) => [...new Set(values.flat())].filter(Boolean).sort((a, b) => a.localeCompare(b, 'it'));
  return {
    materials: unique(rows.map((r) => r.materials ?? [])),
    colors: unique(rows.map((r) => r.colors ?? [])),
    fragrances: unique(rows.map((r) => r.fragrances ?? [])),
    occasions: unique(rows.map((r) => r.occasions ?? [])),
    styles: unique(rows.map((r) => r.styles ?? [])),
    sizes: unique(rows.map((r) => r.sizes ?? [])),
  };
}

export async function getProductBySlug(slug: string): Promise<CatalogueProduct | null> {
  const rows = (await productQuery()
    .where(and(eq(products.slug, slug), eq(products.published, true)))
    .limit(1)) as ProductRow[];
  const rows2 = await hydrate(rows);
  return rows2[0] ?? null;
}

export async function getProductById(id: string): Promise<CatalogueProduct | null> {
  const rows = (await productQuery().where(eq(products.id, id)).limit(1)) as ProductRow[];
  const rows2 = await hydrate(rows);
  return rows2[0] ?? null;
}

export async function getCategories(): Promise<Category[]> {
  const rows = await db
    .select()
    .from(categories)
    .where(eq(categories.published, true))
    .orderBy(asc(categories.position));
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    nameIt: row.nameIt,
    nameEn: row.nameEn,
    descriptionIt: row.descriptionIt,
    descriptionEn: row.descriptionEn,
    position: row.position,
  }));
}

export async function getCollections(): Promise<Collection[]> {
  const now = new Date();
  const rows = await db
    .select()
    .from(collections)
    .where(eq(collections.published, true))
    .orderBy(asc(collections.position));
  return rows
    .filter((row) => (!row.startsAt || row.startsAt <= now) && (!row.endsAt || row.endsAt >= now))
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      nameIt: row.nameIt,
      nameEn: row.nameEn,
      taglineIt: row.taglineIt,
      taglineEn: row.taglineEn,
      descriptionIt: row.descriptionIt,
      descriptionEn: row.descriptionEn,
      season: row.season,
      heroImage: row.heroImage,
      published: row.published,
      position: row.position,
    }))
    // The current season leads; evergreen collections follow; other seasons last.
    .sort((a, b) => seasonRank(a.season, now) - seasonRank(b.season, now) || a.position - b.position);
}

export async function getCollectionBySlug(slug: string): Promise<Collection | null> {
  const all = await getCollections();
  return all.find((item) => item.slug === slug) ?? null;
}

export async function getProductsForCollection(slug: string, limit = 12) {
  const rows = (await productQuery()
    .where(and(eq(products.published, true), eq(collections.slug, slug)))
    .orderBy(desc(products.publishedAt))
    .limit(limit)) as ProductRow[];
  return hydrate(rows);
}

export async function getNewProducts(limit = 4) {
  const rows = (await productQuery()
    .where(and(eq(products.published, true), eq(products.isNew, true)))
    .orderBy(desc(products.publishedAt))
    .limit(limit)) as ProductRow[];
  return hydrate(rows);
}

export async function getFeaturedProducts(limit = 4) {
  const rows = (await productQuery()
    .where(and(eq(products.published, true), eq(products.isFeatured, true)))
    .orderBy(desc(products.publishedAt))
    .limit(limit)) as ProductRow[];
  return hydrate(rows);
}

export async function getRelatedProducts(product: CatalogueProduct, limit = 4) {
  const rows = (await productQuery()
    .where(
      and(
        eq(products.published, true),
        sql`${products.id} <> ${product.id}`,
        product.collectionSlug
          ? or(eq(collections.slug, product.collectionSlug), eq(categories.slug, product.categorySlug))!
          : eq(categories.slug, product.categorySlug),
      ),
    )
    .orderBy(desc(products.isFeatured))
    .limit(limit)) as ProductRow[];
  return hydrate(rows);
}

export async function getProductsByIds(ids: string[]) {
  if (ids.length === 0) return [];
  const rows = (await productQuery()
    .where(and(eq(products.published, true), inArray(products.id, ids)))
    .limit(36)) as ProductRow[];
  return hydrate(rows);
}

export async function getCmsSections(pageKey = 'home') {
  const rows = await db
    .select()
    .from(cmsSections)
    .where(and(eq(cmsSections.pageKey, pageKey), eq(cmsSections.visible, true)))
    .orderBy(asc(cmsSections.position));
  return rows;
}

export async function getFaqs() {
  return db.select().from(faqs).where(eq(faqs.published, true)).orderBy(asc(faqs.position));
}

export async function getBlogPosts(limit = 12) {
  return db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.published, true))
    .orderBy(desc(blogPosts.publishedAt))
    .limit(limit);
}

export async function getBlogPost(slug: string) {
  const rows = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.published, true)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getGalleryImages() {
  return db.select().from(mediaAssets).orderBy(asc(mediaAssets.createdAt));
}

export async function getActivePromotions() {
  const now = new Date();
  const rows = await db.select().from(promotions).where(eq(promotions.published, true));
  return rows.filter((row) => (!row.startsAt || row.startsAt <= now) && (!row.endsAt || row.endsAt >= now));
}

export async function getPublicSetting<T = string>(key: string): Promise<T | null> {
  const rows = await db
    .select()
    .from(appSettings)
    .where(and(eq(appSettings.key, key), eq(appSettings.isPublic, true)))
    .limit(1);
  return (rows[0]?.value as T) ?? null;
}
