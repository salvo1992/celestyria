import './env';
import bcrypt from 'bcryptjs';
import { sql } from 'drizzle-orm';
import { closeDb, getDb } from './client.js';
import {
  appSettings,
  blogPosts,
  categories as categoriesTable,
  cmsSections,
  collections as collectionsTable,
  faqs as faqsTable,
  featureFlags,
  mediaAssets,
  productMedia,
  products as productsTable,
  profiles,
  roles,
  userRoles,
  users,
} from './schema';
import {
  blogPosts as blogData,
  categories as categoryData,
  cmsSections as sectionData,
  collections as collectionData,
  faqs as faqData,
  flags as flagData,
  products as productData,
  settings as settingData,
} from './seed-data';

/**
 * Demo seed. It refreshes catalogue content and CMS copy only.
 * User accounts, quote requests, messages and consents are never deleted here.
 */
async function main() {
  const db = getDb();
  if (process.env.DATABASE_URL && process.env.NODE_ENV === 'production' && process.env.FORCE_SEED !== 'true') {
    console.error('[seed] Refusing to seed a production database without FORCE_SEED=true.');
    process.exit(1);
  }

  console.log('[seed] clearing demo content');
  await db.execute(sql`TRUNCATE TABLE ${productMedia} RESTART IDENTITY CASCADE`);
  await db.delete(productsTable);
  await db.delete(collectionsTable);
  await db.delete(categoriesTable);
  await db.delete(cmsSections);
  await db.delete(faqsTable);
  await db.delete(blogPosts);
  await db.delete(mediaAssets);
  await db.execute(sql`DELETE FROM app_settings WHERE key LIKE 'company.%' OR key LIKE 'lab.%' OR key LIKE 'quote.%' OR key LIKE 'uploads.%'`);

  const roleRows: Array<{ key: 'super_admin' | 'admin' | 'catalogo' | 'marketing' | 'preventivi'; label: string }> = [
    { key: 'super_admin', label: 'Super Admin' },
    { key: 'admin', label: 'Admin' },
    { key: 'catalogo', label: 'Gestore catalogo' },
    { key: 'marketing', label: 'Marketing' },
    { key: 'preventivi', label: 'Operatore preventivi' },
  ];
  for (const role of roleRows) {
    await db.insert(roles).values(role).onConflictDoNothing();
  }

  console.log('[seed] categories');
  const categoryIds = new Map<string, string>();
  for (const [index, item] of categoryData.entries()) {
    const [row] = await db
      .insert(categoriesTable)
      .values({
        slug: item.slug,
        nameIt: item.nameIt,
        nameEn: item.nameEn,
        descriptionIt: item.descriptionIt,
        descriptionEn: item.descriptionEn,
        position: index,
      })
      .returning({ id: categoriesTable.id });
    if (row) categoryIds.set(item.slug, row.id);
  }

  console.log('[seed] collections');
  const collectionIds = new Map<string, string>();
  for (const [index, item] of collectionData.entries()) {
    const [row] = await db
      .insert(collectionsTable)
      .values({
        slug: item.slug,
        nameIt: item.nameIt,
        nameEn: item.nameEn,
        taglineIt: item.taglineIt,
        taglineEn: item.taglineEn,
        descriptionIt: item.descriptionIt,
        descriptionEn: item.descriptionEn,
        season: item.season,
        heroImage: `/media/${item.hero}`,
        published: true,
        position: index,
      })
      .returning({ id: collectionsTable.id });
    if (row) collectionIds.set(item.slug, row.id);
  }

  console.log('[seed] products');
  const imageMeta: Record<string, { w: number; h: number }> = {};
  for (const item of productData) {
    let isNew = item.isNew === true;
    let isFeatured = item.isFeatured === true;
    const [row] = await db
      .insert(productsTable)
      .values({
        slug: item.slug,
        nameIt: item.nameIt,
        nameEn: item.nameEn,
        shortIt: item.shortIt,
        shortEn: item.shortEn,
        emotionalIt: item.emotionalIt,
        emotionalEn: item.emotionalEn,
        technicalIt: item.technicalIt,
        technicalEn: item.technicalEn,
        categoryId: categoryIds.get(item.category) ?? null,
        collectionId: collectionIds.get(item.collection) ?? null,
        priceMode: 'nascosto',
        materials: item.materials,
        fragrances: item.fragrances,
        colors: item.colors,
        sizes: item.sizes,
        occasions: item.occasions,
        styles: item.styles,
        customizable: item.customizable,
        decorativeOnly: item.decorativeOnly,
        burnable: item.burnable,
        isConcept: true,
        isNew,
        isFeatured,
        published: true,
        publishedAt: new Date(),
      })
      .returning({ id: productsTable.id });

    if (!row) continue;
    const images = [item.image, ...(item.gallery ?? [])];
    for (const [index, image] of images.entries()) {
      const meta = imageMeta[image] ?? { w: 1200, h: 900 };
      await db.insert(productMedia).values({
        productId: row.id,
        url: `/media/${image}`,
        altIt: `${item.nameIt} — concept illustrativo generato con intelligenza artificiale`,
        altEn: `${item.nameEn} — illustrative concept generated with artificial intelligence`,
        width: meta.w,
        height: meta.h,
        isConcept: true,
        position: index,
      });
    }
    await db.insert(mediaAssets).values({
      url: `/media/${item.image}`,
      kind: 'image',
      altIt: `${item.nameIt} — concept illustrativo`,
      altEn: `${item.nameEn} — illustrative concept`,
      isAiConcept: true,
      licence: 'AI-generated for CELESTYRIA project — illustrative concept',
      prompt: `Product concept photograph for ${item.nameIt} (see docs/media-manifest.json)`,
    });
  }

  // Extra gallery images: from the simplest shapes to the sculpted pieces.
  const galleryExtras = [
    {
      file: 'candela-coppia-semplice.jpg',
      altIt: 'Candele a colonna semplici in cera avorio — concept illustrativo',
      altEn: 'Simple ivory pillar candles — illustrative concept',
    },
    {
      file: 'candela-margherite.jpg',
      altIt: 'Candela con margherite applicate, stile botanico — concept illustrativo',
      altEn: 'Pillar candle with daisy flowers, botanical style — illustrative concept',
    },
    {
      file: 'candela-tulipani.jpg',
      altIt: 'Candele a forma di tulipano in cera giallo e lilla — concept illustrativo',
      altEn: 'Tulip shaped candles in yellow and lilac wax — illustrative concept',
    },
    {
      file: 'candela-glicine-vetro.jpg',
      altIt: 'Candela profumata al glicine in vasetto di vetro satinato — concept illustrativo',
      altEn: 'Wisteria scented candle in a frosted glass jar — illustrative concept',
    },
    {
      file: 'candela-scultura-oro.jpg',
      altIt: 'Scultura di cera con petali intagliati e foglia oro — concept illustrativo',
      altEn: 'Carved wax sculpture with layered petals and gold leaf — illustrative concept',
    },
  ];

  for (const extra of galleryExtras) {
    await db.insert(mediaAssets).values({
      url: `/media/${extra.file}`,
      kind: 'image',
      altIt: extra.altIt,
      altEn: extra.altEn,
      width: 880,
      height: 1184,
      isAiConcept: true,
      licence: 'AI-generated for CELESTYRIA project — illustrative concept',
      prompt: 'Gallery concept photograph (see docs/media-manifest.json)',
    });
  }

  console.log('[seed] CMS sections, FAQ, journal');
  for (const [index, section] of sectionData.entries()) {
    await db.insert(cmsSections).values({
      pageKey: 'home',
      key: section.key,
      kickerIt: section.kickerIt,
      kickerEn: section.kickerEn,
      titleIt: section.titleIt,
      titleEn: section.titleEn,
      bodyIt: section.bodyIt,
      bodyEn: section.bodyEn,
      ctaLabelIt: 'ctaLabelIt' in section ? section.ctaLabelIt : null,
      ctaLabelEn: 'ctaLabelEn' in section ? section.ctaLabelEn : null,
      ctaHref: 'ctaHref' in section ? section.ctaHref : null,
      visible: true,
      position: index,
    });
  }

  for (const [index, item] of faqData.entries()) {
    await db.insert(faqsTable).values({ ...item, position: index, published: true });
  }

  for (const post of blogData) {
    await db.insert(blogPosts).values({
      slug: post.slug,
      titleIt: post.titleIt,
      titleEn: post.titleEn,
      excerptIt: post.excerptIt,
      excerptEn: post.excerptEn,
      bodyIt: post.bodyIt,
      bodyEn: post.bodyEn,
      coverImage: `/media/${post.cover}`,
      readingMinutes: post.readingMinutes,
      published: true,
      publishedAt: new Date(),
    });
  }

  console.log('[seed] settings and feature flags');
  for (const item of settingData) {
    await db.insert(appSettings).values({
      key: item.key,
      value: item.value,
      label: item.label,
      isPublic: item.isPublic,
    });
  }
  for (const flag of flagData) {
    await db
      .insert(featureFlags)
      .values({ key: flag.key, description: flag.description, enabled: flag.enabled })
      .onConflictDoUpdate({ target: featureFlags.key, set: { description: flag.description } });
  }

  console.log('[seed] administrator');
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@celestyria.local').toLowerCase();
  const existing = await db.select({ id: users.id }).from(users).limit(1);
  if (existing.length === 0) {
    let password = process.env.ADMIN_PASSWORD;
    let generated = false;
    if (!password) {
      password = `Cs-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 8)}!`;
      generated = true;
    }
    const hash = await bcrypt.hash(password, 12);
    const [admin] = await db
      .insert(users)
      .values({ email: adminEmail, passwordHash: hash, displayName: 'Atelier CELESTYRIA', emailVerifiedAt: new Date() })
      .returning({ id: users.id });
    if (admin) {
      await db.insert(profiles).values({ userId: admin.id, locale: 'it' }).onConflictDoNothing();
      await db.insert(userRoles).values({ userId: admin.id, role: 'super_admin' }).onConflictDoNothing();
    }
    if (generated) {
      console.log(`[seed] generated administrator password (shown once, not stored): ${password}`);
    } else {
      console.log('[seed] administrator created from ADMIN_EMAIL / ADMIN_PASSWORD');
    }
  } else {
    console.log('[seed] users already exist, administrator untouched');
  }

  const countResult = await db.execute<{ count: string }>(sql`SELECT count(*)::text AS count FROM products`);
  const count = (countResult as unknown as { rows: Array<{ count: string }> }).rows?.[0]?.count ?? String(productData.length);
  console.log(`[seed] done — ${count} products, demo content refreshed`);
  await closeDb();
}

main().catch(async (error) => {
  console.error('[seed] failed:', error);
  await closeDb().catch(() => undefined);
  process.exit(1);
});
