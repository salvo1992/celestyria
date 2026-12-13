/** Shared domain types used by web, mobile shell and API client. */

export const LOCALES = ['it', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const QUOTE_STATUSES = [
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
] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_LABELS_IT: Record<QuoteStatus, string> = {
  nuova: 'Nuova',
  in_valutazione: 'In valutazione',
  attesa_informazioni: 'In attesa di informazioni',
  fattibilita_tecnica: 'Fattibilità tecnica',
  concept_in_preparazione: 'Concept in preparazione',
  preventivo_inviato: 'Preventivo inviato',
  interesse_confermato: 'Interesse confermato',
  non_accettato: 'Non accettato',
  in_lavorazione: 'In lavorazione',
  completato: 'Completato',
  archiviato: 'Archiviato',
};

/** Allowed transitions of a quote request (chapter 10). Enforced server-side. */
export const QUOTE_STATUS_TRANSITIONS: Record<QuoteStatus, QuoteStatus[]> = {
  nuova: ['in_valutazione', 'attesa_informazioni', 'archiviato'],
  in_valutazione: [
    'attesa_informazioni',
    'fattibilita_tecnica',
    'concept_in_preparazione',
    'non_accettato',
    'archiviato',
  ],
  attesa_informazioni: ['in_valutazione', 'non_accettato', 'archiviato'],
  fattibilita_tecnica: ['concept_in_preparazione', 'preventivo_inviato', 'non_accettato'],
  concept_in_preparazione: ['preventivo_inviato', 'non_accettato'],
  preventivo_inviato: ['interesse_confermato', 'non_accettato', 'attesa_informazioni'],
  interesse_confermato: ['in_lavorazione', 'non_accettato', 'archiviato'],
  non_accettato: ['in_valutazione', 'archiviato'],
  in_lavorazione: ['completato'],
  completato: ['archiviato'],
  archiviato: [],
};

export const USER_ROLES = [
  'super_admin',
  'admin',
  'catalogo',
  'marketing',
  'preventivi',
] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS_IT: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  catalogo: 'Gestore catalogo',
  marketing: 'Marketing',
  preventivi: 'Operatore preventivi',
};

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  roles: UserRole[];
}

export interface Category {
  id: string;
  slug: string;
  nameIt: string;
  nameEn: string;
  descriptionIt: string | null;
  descriptionEn: string | null;
  position: number;
}

export interface Collection {
  id: string;
  slug: string;
  nameIt: string;
  nameEn: string;
  taglineIt: string | null;
  taglineEn: string | null;
  descriptionIt: string | null;
  descriptionEn: string | null;
  season: string | null;
  heroImage: string | null;
  published: boolean;
  position: number;
}

export interface ProductMedia {
  id: string;
  url: string;
  altIt: string;
  altEn: string;
  width: number;
  height: number;
  isConcept: boolean;
  position: number;
}

export type PriceMode = 'nascosto' | 'fascia' | 'indicativo';

export interface ProductVariant {
  id: string;
  nameIt: string;
  nameEn: string;
  priceCents: number | null;
}

export interface Product {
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
  categorySlug: string;
  collectionSlug: string | null;
  priceMode: PriceMode;
  priceCents: number | null;
  priceFromCents: number | null;
  priceToCents: number | null;
  materials: string[];
  fragrance: string[];
  colors: string[];
  sizes: string[];
  occasions: string[];
  styles: string[];
  customizable: boolean;
  decorativeOnly: boolean;
  burnable: boolean;
  leadTimeDays: string | null;
  isConcept: boolean;
  isNew: boolean;
  isFeatured: boolean;
  published: boolean;
  media: ProductMedia[];
  variants?: ProductVariant[];
}

export interface QuoteSummary {
  id: string;
  code: string;
  status: QuoteStatus;
  createdAt: string;
  projectTitle: string;
}

export interface QuoteItem {
  description: string;
  quantity: number;
  unitPriceCents: number;
}

export interface ApiError {
  error: string;
  message: string;
  correlationId?: string;
}
