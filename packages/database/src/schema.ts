import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

/**
 * CELESTYRIA — PostgreSQL schema (Drizzle ORM).
 * Chapter 17 of the master specification. Commerce tables exist so the future
 * release has a stable contract, but they stay unused and behind a server-side
 * feature flag in this release.
 */

export const quoteStatusEnum = pgEnum('quote_status', [
  'nuova',
  'in_valutazione',
  'attesa_informazioni',
  'fattibilita_tecnica',
  'concept_in_preparazione',
  'preventivo_inviato',
  'interesse_confermato',
  'non_accettato',
  'in_lavorazione',
  'completato',
  'archiviato',
]);

export const roleEnum = pgEnum('user_role_kind', [
  'super_admin',
  'admin',
  'catalogo',
  'marketing',
  'preventivi',
]);

export const priceModeEnum = pgEnum('price_mode', ['nascosto', 'fascia', 'indicativo']);
export const projectStatusEnum = pgEnum('project_status', ['bozza', 'inviato', 'archiviato']);
export const messageAuthorEnum = pgEnum('message_author', ['cliente', 'atelier', 'sistema']);
export const uploadStatusEnum = pgEnum('upload_status', [
  'quarantena',
  'verificato',
  'rifiutato',
]);
export const consentKindEnum = pgEnum('consent_kind', [
  'privacy',
  'cookie_necessari',
  'cookie_statistiche',
  'cookie_marketing',
  'newsletter',
  'marketing',
  'termini',
]);

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
};

// ───────────────────────────── Identity ─────────────────────────────

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: varchar('email', { length: 254 }).notNull(),
    passwordHash: text('password_hash').notNull(),
    displayName: varchar('display_name', { length: 120 }).notNull(),
    emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
    marketingOptIn: boolean('marketing_opt_in').notNull().default(false),
    isDisabled: boolean('is_disabled').notNull().default(false),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
    failedLoginCount: integer('failed_login_count').notNull().default(0),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    twoFactorSecret: text('two_factor_secret'),
    ...timestamps,
  },
  (t) => [uniqueIndex('users_email_key').on(t.email)],
);

export const profiles = pgTable('profiles', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  phone: varchar('phone', { length: 40 }),
  company: varchar('company', { length: 160 }),
  country: varchar('country', { length: 2 }).default('IT'),
  locale: varchar('locale', { length: 5 }).notNull().default('it'),
  notes: text('notes'),
  ...timestamps,
});

export const roles = pgTable('roles', {
  key: roleEnum('key').primaryKey(),
  label: varchar('label', { length: 80 }).notNull(),
  description: text('description'),
});

export const userRoles = pgTable(
  'user_roles',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: roleEnum('role').notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('user_roles_key').on(t.userId, t.role)],
);

export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    userAgent: varchar('user_agent', { length: 400 }),
    ipHash: varchar('ip_hash', { length: 64 }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('sessions_token_key').on(t.tokenHash), index('sessions_user_idx').on(t.userId)],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('password_reset_token_key').on(t.tokenHash)],
);

export const accountDeletionRequests = pgTable('account_deletion_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  reason: text('reason'),
  requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp('processed_at', { withTimezone: true }),
});

// ───────────────────────────── Catalogue ─────────────────────────────

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: varchar('slug', { length: 80 }).notNull(),
    nameIt: varchar('name_it', { length: 120 }).notNull(),
    nameEn: varchar('name_en', { length: 120 }).notNull(),
    descriptionIt: text('description_it'),
    descriptionEn: text('description_en'),
    position: integer('position').notNull().default(0),
    published: boolean('published').notNull().default(true),
    ...timestamps,
  },
  (t) => [uniqueIndex('categories_slug_key').on(t.slug)],
);

export const collections = pgTable(
  'collections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: varchar('slug', { length: 80 }).notNull(),
    nameIt: varchar('name_it', { length: 120 }).notNull(),
    nameEn: varchar('name_en', { length: 120 }).notNull(),
    taglineIt: varchar('tagline_it', { length: 200 }),
    taglineEn: varchar('tagline_en', { length: 200 }),
    descriptionIt: text('description_it'),
    descriptionEn: text('description_en'),
    season: varchar('season', { length: 40 }),
    heroImage: varchar('hero_image', { length: 300 }),
    /** Seasonal collections can be scheduled from the CMS (chapter 14). */
    startsAt: timestamp('starts_at', { withTimezone: true }),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    published: boolean('published').notNull().default(true),
    position: integer('position').notNull().default(0),
    ...timestamps,
  },
  (t) => [uniqueIndex('collections_slug_key').on(t.slug)],
);

export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: varchar('slug', { length: 100 }).notNull(),
    nameIt: varchar('name_it', { length: 160 }).notNull(),
    nameEn: varchar('name_en', { length: 160 }).notNull(),
    shortIt: varchar('short_it', { length: 400 }).notNull(),
    shortEn: varchar('short_en', { length: 400 }).notNull(),
    emotionalIt: text('emotional_it'),
    emotionalEn: text('emotional_en'),
    technicalIt: text('technical_it'),
    technicalEn: text('technical_en'),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    collectionId: uuid('collection_id').references(() => collections.id, { onDelete: 'set null' }),
    priceMode: priceModeEnum('price_mode').notNull().default('nascosto'),
    priceCents: integer('price_cents'),
    priceFromCents: integer('price_from_cents'),
    priceToCents: integer('price_to_cents'),
    materials: jsonb('materials').$type<string[]>().notNull().default([]),
    fragrances: jsonb('fragrances').$type<string[]>().notNull().default([]),
    colors: jsonb('colors').$type<string[]>().notNull().default([]),
    sizes: jsonb('sizes').$type<string[]>().notNull().default([]),
    occasions: jsonb('occasions').$type<string[]>().notNull().default([]),
    styles: jsonb('styles').$type<string[]>().notNull().default([]),
    dimensionsLabel: varchar('dimensions_label', { length: 120 }),
    weightLabel: varchar('weight_label', { length: 80 }),
    leadTimeLabel: varchar('lead_time_label', { length: 160 }),
    customizable: boolean('customizable').notNull().default(false),
    decorativeOnly: boolean('decorative_only').notNull().default(false),
    burnable: boolean('burnable').notNull().default(true),
    isConcept: boolean('is_concept').notNull().default(true),
    isNew: boolean('is_new').notNull().default(false),
    isFeatured: boolean('is_featured').notNull().default(false),
    published: boolean('published').notNull().default(false),
    seoTitle: varchar('seo_title', { length: 180 }),
    seoDescription: varchar('seo_description', { length: 320 }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('products_slug_key').on(t.slug),
    index('products_category_idx').on(t.categoryId),
    index('products_collection_idx').on(t.collectionId),
  ],
);

export const productMedia = pgTable(
  'product_media',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    url: varchar('url', { length: 300 }).notNull(),
    altIt: varchar('alt_it', { length: 240 }).notNull(),
    altEn: varchar('alt_en', { length: 240 }).notNull(),
    width: integer('width').notNull().default(0),
    height: integer('height').notNull().default(0),
    isConcept: boolean('is_concept').notNull().default(true),
    focalPoint: varchar('focal_point', { length: 40 }).default('50% 50%'),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('product_media_product_idx').on(t.productId)],
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    nameIt: varchar('name_it', { length: 120 }).notNull(),
    nameEn: varchar('name_en', { length: 120 }).notNull(),
    priceCents: integer('price_cents'),
    position: integer('position').notNull().default(0),
  },
  (t) => [index('product_variants_product_idx').on(t.productId)],
);

export const materials = pgTable('materials', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 60 }).notNull(),
  nameIt: varchar('name_it', { length: 80 }).notNull(),
  nameEn: varchar('name_en', { length: 80 }).notNull(),
  descriptionIt: text('description_it'),
  descriptionEn: text('description_en'),
  available: boolean('available').notNull().default(true),
  position: integer('position').notNull().default(0),
});

export const fragrances = pgTable('fragrances', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 60 }).notNull(),
  nameIt: varchar('name_it', { length: 80 }).notNull(),
  nameEn: varchar('name_en', { length: 80 }).notNull(),
  family: varchar('family', { length: 40 }),
  available: boolean('available').notNull().default(true),
  position: integer('position').notNull().default(0),
});

export const colors = pgTable('colors', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 60 }).notNull(),
  nameIt: varchar('name_it', { length: 80 }).notNull(),
  nameEn: varchar('name_en', { length: 80 }).notNull(),
  hex: varchar('hex', { length: 7 }).notNull(),
  palette: varchar('palette', { length: 40 }).default('atelier'),
  position: integer('position').notNull().default(0),
});

export const model3dAssets = pgTable('model_3d_assets', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 120 }).notNull(),
  shapeKey: varchar('shape_key', { length: 60 }),
  storageKey: varchar('storage_key', { length: 300 }).notNull(),
  format: varchar('format', { length: 10 }).notNull().default('glb'),
  isPublic: boolean('is_public').notNull().default(true),
  approvedForPreview: boolean('approved_for_preview').notNull().default(false),
  licenceNote: text('licence_note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ───────────────────────────── Customer interaction ─────────────────────────────

export const favorites = pgTable(
  'favorites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    guestToken: varchar('guest_token', { length: 64 }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('favorites_unique').on(t.userId, t.productId)],
);

export const customProjects = pgTable(
  'custom_projects',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    guestToken: varchar('guest_token', { length: 64 }),
    title: varchar('title', { length: 160 }).notNull(),
    status: projectStatusEnum('status').notNull().default('bozza'),
    currentStep: varchar('current_step', { length: 40 }).notNull().default('forma'),
    configuration: jsonb('configuration').$type<Record<string, unknown>>().notNull().default({}),
    quantity: integer('quantity').notNull().default(1),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index('custom_projects_user_idx').on(t.userId)],
);

export const projectConfigurations = pgTable('project_configurations', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => customProjects.id, { onDelete: 'cascade' }),
  step: varchar('step', { length: 40 }).notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const projectAttachments = pgTable(
  'project_attachments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    projectId: uuid('project_id').references(() => customProjects.id, { onDelete: 'cascade' }),
    quoteRequestId: uuid('quote_request_id'),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    originalName: varchar('original_name', { length: 240 }).notNull(),
    storageKey: varchar('storage_key', { length: 300 }).notNull(),
    mimeType: varchar('mime_type', { length: 120 }).notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    checksum: varchar('checksum', { length: 64 }),
    status: uploadStatusEnum('status').notNull().default('quarantena'),
    scanNote: text('scan_note'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('project_attachments_project_idx').on(t.projectId)],
);

export const quoteRequests = pgTable(
  'quote_requests',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    code: varchar('code', { length: 24 }).notNull(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    projectId: uuid('project_id').references(() => customProjects.id, { onDelete: 'set null' }),
    customerName: varchar('customer_name', { length: 160 }).notNull(),
    customerEmail: varchar('customer_email', { length: 254 }).notNull(),
    customerPhone: varchar('customer_phone', { length: 40 }),
    company: varchar('company', { length: 160 }),
    sourcePage: varchar('source_page', { length: 120 }),
    notes: text('notes'),
    configuration: jsonb('configuration').$type<Record<string, unknown>>(),
    quantity: integer('quantity').notNull().default(1),
    budgetLabel: varchar('budget_label', { length: 60 }),
    desiredDate: varchar('desired_date', { length: 20 }),
    status: quoteStatusEnum('status').notNull().default('nuova'),
    assignedTo: uuid('assigned_to').references(() => users.id, { onDelete: 'set null' }),
    submissionKey: uuid('submission_key'),
    marketingConsent: boolean('marketing_consent').notNull().default(false),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex('quote_requests_code_key').on(t.code),
    uniqueIndex('quote_requests_submission_key').on(t.submissionKey),
    index('quote_requests_email_idx').on(t.customerEmail),
    index('quote_requests_status_idx').on(t.status),
  ],
);

export const quotes = pgTable(
  'quotes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    quoteRequestId: uuid('quote_request_id')
      .notNull()
      .references(() => quoteRequests.id, { onDelete: 'cascade' }),
    version: integer('version').notNull().default(1),
    currency: varchar('currency', { length: 3 }).notNull().default('EUR'),
    subtotalCents: integer('subtotal_cents').notNull().default(0),
    design3dCents: integer('design_3d_cents').notNull().default(0),
    packagingCents: integer('packaging_cents').notNull().default(0),
    shippingCents: integer('shipping_cents').notNull().default(0),
    totalCents: integer('total_cents').notNull().default(0),
    vatNote: varchar('vat_note', { length: 240 }),
    notes: text('notes'),
    validUntil: timestamp('valid_until', { withTimezone: true }),
    pdfKey: varchar('pdf_key', { length: 300 }),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('quotes_request_version_key').on(t.quoteRequestId, t.version)],
);

export const quoteItems = pgTable('quote_items', {
  id: uuid('id').primaryKey().defaultRandom(),
  quoteId: uuid('quote_id')
    .notNull()
    .references(() => quotes.id, { onDelete: 'cascade' }),
  description: varchar('description', { length: 240 }).notNull(),
  quantity: integer('quantity').notNull().default(1),
  unitPriceCents: integer('unit_price_cents').notNull().default(0),
  position: integer('position').notNull().default(0),
});

export const quoteStatusHistory = pgTable('quote_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  quoteRequestId: uuid('quote_request_id')
    .notNull()
    .references(() => quoteRequests.id, { onDelete: 'cascade' }),
  fromStatus: quoteStatusEnum('from_status'),
  toStatus: quoteStatusEnum('to_status').notNull(),
  note: text('note'),
  changedBy: uuid('changed_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const conversations = pgTable('conversations', {
  id: uuid('id').primaryKey().defaultRandom(),
  quoteRequestId: uuid('quote_request_id')
    .notNull()
    .references(() => quoteRequests.id, { onDelete: 'cascade' }),
  lastMessageAt: timestamp('last_message_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    author: messageAuthorEnum('author').notNull(),
    authorUserId: uuid('author_user_id').references(() => users.id, { onDelete: 'set null' }),
    body: text('body').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('messages_conversation_idx').on(t.conversationId)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
    audience: varchar('audience', { length: 20 }).notNull().default('cliente'),
    kind: varchar('kind', { length: 40 }).notNull(),
    title: varchar('title', { length: 160 }).notNull(),
    body: text('body'),
    url: varchar('url', { length: 300 }),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('notifications_user_idx').on(t.userId)],
);

export const contactMessages = pgTable('contact_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 120 }).notNull(),
  email: varchar('email', { length: 254 }).notNull(),
  phone: varchar('phone', { length: 40 }),
  subject: varchar('subject', { length: 180 }).notNull(),
  message: text('message').notNull(),
  locale: varchar('locale', { length: 5 }).notNull().default('it'),
  handledAt: timestamp('handled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const reviews = pgTable('reviews', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
  authorName: varchar('author_name', { length: 120 }).notNull(),
  rating: integer('rating').notNull(),
  body: text('body').notNull(),
  verified: boolean('verified').notNull().default(false),
  published: boolean('published').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// ───────────────────────────── Marketing & CMS ─────────────────────────────

export const promotions = pgTable('promotions', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: varchar('slug', { length: 80 }).notNull(),
  titleIt: varchar('title_it', { length: 160 }).notNull(),
  titleEn: varchar('title_en', { length: 160 }).notNull(),
  bodyIt: text('body_it'),
  bodyEn: text('body_en'),
  image: varchar('image', { length: 300 }),
  startsAt: timestamp('starts_at', { withTimezone: true }),
  endsAt: timestamp('ends_at', { withTimezone: true }),
  ctaHref: varchar('cta_href', { length: 200 }),
  published: boolean('published').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const campaigns = pgTable('campaigns', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 160 }).notNull(),
  channel: varchar('channel', { length: 40 }).notNull().default('instagram'),
  status: varchar('status', { length: 20 }).notNull().default('bozza'),
  scheduledFor: timestamp('scheduled_for', { withTimezone: true }),
  contentIt: text('content_it'),
  contentEn: text('content_en'),
  hashtags: jsonb('hashtags').$type<string[]>().notNull().default([]),
  mediaUrl: varchar('media_url', { length: 300 }),
  utmCampaign: varchar('utm_campaign', { length: 80 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const campaignEvents = pgTable('campaign_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  campaignId: uuid('campaign_id').references(() => campaigns.id, { onDelete: 'cascade' }),
  kind: varchar('kind', { length: 40 }).notNull(),
  payload: jsonb('payload').$type<Record<string, unknown>>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const newsletterSubscriptions = pgTable(
  'newsletter_subscriptions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    email: varchar('email', { length: 254 }).notNull(),
    locale: varchar('locale', { length: 5 }).notNull().default('it'),
    source: varchar('source', { length: 60 }),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }).notNull().defaultNow(),
    unsubscribedAt: timestamp('unsubscribed_at', { withTimezone: true }),
    consentTextHash: varchar('consent_text_hash', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('newsletter_email_key').on(t.email)],
);

export const blogPosts = pgTable(
  'blog_posts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: varchar('slug', { length: 100 }).notNull(),
    titleIt: varchar('title_it', { length: 200 }).notNull(),
    titleEn: varchar('title_en', { length: 200 }).notNull(),
    excerptIt: text('excerpt_it').notNull(),
    excerptEn: text('excerpt_en').notNull(),
    bodyIt: text('body_it').notNull(),
    bodyEn: text('body_en').notNull(),
    coverImage: varchar('cover_image', { length: 300 }),
    readingMinutes: integer('reading_minutes').notNull().default(4),
    seoTitle: varchar('seo_title', { length: 180 }),
    seoDescription: varchar('seo_description', { length: 320 }),
    published: boolean('published').notNull().default(false),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    ...timestamps,
  },
  (t) => [uniqueIndex('blog_posts_slug_key').on(t.slug)],
);

export const cmsPages = pgTable(
  'cms_pages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    key: varchar('key', { length: 80 }).notNull(),
    titleIt: varchar('title_it', { length: 200 }).notNull(),
    titleEn: varchar('title_en', { length: 200 }).notNull(),
    introIt: text('intro_it'),
    introEn: text('intro_en'),
    bodyIt: text('body_it'),
    bodyEn: text('body_en'),
    published: boolean('published').notNull().default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('cms_pages_key_key').on(t.key)],
);

export const cmsSections = pgTable(
  'cms_sections',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    pageKey: varchar('page_key', { length: 80 }).notNull().default('home'),
    key: varchar('key', { length: 80 }).notNull(),
    titleIt: varchar('title_it', { length: 200 }).notNull(),
    titleEn: varchar('title_en', { length: 200 }).notNull(),
    kickerIt: varchar('kicker_it', { length: 120 }),
    kickerEn: varchar('kicker_en', { length: 120 }),
    bodyIt: text('body_it'),
    bodyEn: text('body_en'),
    ctaLabelIt: varchar('cta_label_it', { length: 80 }),
    ctaLabelEn: varchar('cta_label_en', { length: 80 }),
    ctaHref: varchar('cta_href', { length: 200 }),
    visible: boolean('visible').notNull().default(true),
    position: integer('position').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex('cms_sections_page_key').on(t.pageKey, t.key)],
);

export const faqs = pgTable('faqs', {
  id: uuid('id').primaryKey().defaultRandom(),
  category: varchar('category', { length: 40 }).notNull().default('generale'),
  questionIt: varchar('question_it', { length: 300 }).notNull(),
  questionEn: varchar('question_en', { length: 300 }).notNull(),
  answerIt: text('answer_it').notNull(),
  answerEn: text('answer_en').notNull(),
  position: integer('position').notNull().default(0),
  published: boolean('published').notNull().default(true),
});

export const mediaAssets = pgTable('media_assets', {
  id: uuid('id').primaryKey().defaultRandom(),
  url: varchar('url', { length: 300 }).notNull(),
  kind: varchar('kind', { length: 40 }).notNull().default('image'),
  altIt: varchar('alt_it', { length: 240 }),
  altEn: varchar('alt_en', { length: 240 }),
  width: integer('width').notNull().default(0),
  height: integer('height').notNull().default(0),
  isAiConcept: boolean('is_ai_concept').notNull().default(false),
  prompt: text('prompt'),
  licence: varchar('licence', { length: 120 }),
  storageKey: varchar('storage_key', { length: 300 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const consentRecords = pgTable('consent_records', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  sessionKey: varchar('session_key', { length: 64 }),
  kind: consentKindEnum('kind').notNull(),
  granted: boolean('granted').notNull(),
  policyVersion: varchar('policy_version', { length: 20 }).notNull().default('2026-01'),
  ipHash: varchar('ip_hash', { length: 64 }),
  userAgent: varchar('user_agent', { length: 300 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorId: uuid('actor_id').references(() => users.id, { onDelete: 'set null' }),
  action: varchar('action', { length: 80 }).notNull(),
  entity: varchar('entity', { length: 60 }).notNull(),
  entityId: varchar('entity_id', { length: 80 }),
  payload: jsonb('payload').$type<Record<string, unknown>>(),
  ipHash: varchar('ip_hash', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const appSettings = pgTable(
  'app_settings',
  {
    key: varchar('key', { length: 80 }).primaryKey(),
    value: jsonb('value').$type<unknown>(),
    label: varchar('label', { length: 160 }),
    isPublic: boolean('is_public').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('app_settings_public_idx').on(t.isPublic)],
);

export const featureFlags = pgTable('feature_flags', {
  key: varchar('key', { length: 60 }).primaryKey(),
  description: text('description'),
  enabled: boolean('enabled').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimits = pgTable('rate_limits', {
  key: varchar('key', { length: 160 }).primaryKey(),
  windowStart: timestamp('window_start', { withTimezone: true }).notNull().defaultNow(),
  count: integer('count').notNull().default(0),
});

export const emailLog = pgTable('email_log', {
  id: uuid('id').primaryKey().defaultRandom(),
  toAddress: varchar('to_address', { length: 254 }).notNull(),
  template: varchar('template', { length: 60 }).notNull(),
  status: varchar('status', { length: 20 }).notNull().default('queued'),
  attempts: integer('attempts').notNull().default(0),
  lastError: text('last_error'),
  providerId: varchar('provider_id', { length: 120 }),
  relatedQuoteId: uuid('related_quote_id').references(() => quoteRequests.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  sentAt: timestamp('sent_at', { withTimezone: true }),
});

// ───────────── Future commerce (created, disabled, never exposed) ─────────────

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  status: varchar('status', { length: 20 }).notNull().default('draft'),
  totalCents: integer('total_cents').notNull().default(0),
  currency: varchar('currency', { length: 3 }).notNull().default('EUR'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').references(() => orders.id, { onDelete: 'cascade' }),
  provider: varchar('provider', { length: 40 }),
  status: varchar('status', { length: 20 }).notNull().default('disabled'),
  amountCents: integer('amount_cents').notNull().default(0),
  providerRef: varchar('provider_ref', { length: 160 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const shipments = pgTable('shipments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id').references(() => orders.id, { onDelete: 'cascade' }),
  carrier: varchar('carrier', { length: 80 }),
  tracking: varchar('tracking', { length: 120 }),
  status: varchar('status', { length: 20 }).notNull().default('disabled'),
  shippedAt: timestamp('shipped_at', { withTimezone: true }),
});

export const inventory = pgTable('inventory', {
  id: uuid('id').primaryKey().defaultRandom(),
  productId: uuid('product_id').references(() => products.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').notNull().default(0),
  unitCostCents: numeric('unit_cost_cents', { precision: 10, scale: 2 }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
