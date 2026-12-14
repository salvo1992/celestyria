import { z } from 'zod';

/** Shared Zod schemas: the same rules apply in the browser and on the server. */

export const emailSchema = z
  .string()
  .trim()
  .min(5, 'Inserisci un indirizzo email.')
  .max(254, 'Email troppo lunga.')
  .email('Formato email non valido.')
  .transform((v) => v.toLowerCase());

export const passwordSchema = z
  .string()
  .min(10, 'La password deve avere almeno 10 caratteri.')
  .max(200, 'Password troppo lunga.')
  .refine((v) => /[a-zA-Z]/.test(v) && /[0-9]/.test(v), {
    message: 'La password deve contenere lettere e numeri.',
  });

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, 'Inserisci il tuo nome.').max(80),
  email: emailSchema,
  password: passwordSchema,
  privacy: z.literal(true, {
    errorMap: () => ({ message: 'Devi accettare la privacy policy.' }),
  }),
  newsletter: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Inserisci la password.'),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Inserisci il tuo nome.').max(80),
  email: emailSchema,
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  subject: z.string().trim().min(3, 'Inserisci un oggetto.').max(140),
  message: z.string().trim().min(20, 'Scrivi almeno 20 caratteri.').max(4000),
  privacy: z.literal(true, { errorMap: () => ({ message: 'Accetta la privacy policy.' }) }),
  /** Honeypot: must stay empty. */
  website: z.string().max(0).optional().or(z.literal('')),
});

export const newsletterSchema = z.object({
  email: emailSchema,
  consent: z.literal(true, { errorMap: () => ({ message: 'Serve il consenso esplicito.' }) }),
  source: z.string().max(60).optional(),
});

export const CONFIG_STEPS = [
  'forma',
  'dimensioni',
  'materiali',
  'colori',
  'profumazioni',
  'uso',
  'personalizzazione',
  'allegati',
  'preview',
  'riepilogo',
] as const;
export type ConfigStep = (typeof CONFIG_STEPS)[number];

export const colorHex = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Colore non valido (formato #RRGGBB).');

export const configurationSchema = z.object({
  shape: z.string().trim().min(1, 'Scegli una forma.').max(80),
  shapeNotes: z.string().trim().max(500).optional().or(z.literal('')),
  sizePreset: z.string().trim().max(60).optional().or(z.literal('')),
  sizeCm: z
    .object({
      width: z.number().min(3).max(60).optional(),
      height: z.number().min(3).max(60).optional(),
      depth: z.number().min(3).max(60).optional(),
    })
    .optional(),
  material: z.string().trim().max(60).optional().or(z.literal('')),
  waxColors: z.array(colorHex).max(6).optional().default([]),
  colorNotes: z.string().trim().max(300).optional().or(z.literal('')),
  fragrances: z.array(z.string().trim().max(60)).max(4).optional().default([]),
  fragranceNotes: z.string().trim().max(300).optional().or(z.literal('')),
  usage: z.enum(['accensione', 'decorativo', 'bomboniera', 'regalo', 'arredo', 'evento', 'collezione']),
  personalization: z
    .object({
      name: z.string().trim().max(60).optional().or(z.literal('')),
      initials: z.string().trim().max(12).optional().or(z.literal('')),
      dedication: z.string().trim().max(220).optional().or(z.literal('')),
      date: z.string().trim().max(20).optional().or(z.literal('')),
      theme: z.string().trim().max(80).optional().or(z.literal('')),
      occasion: z.string().trim().max(80).optional().or(z.literal('')),
      decorations: z.string().trim().max(300).optional().or(z.literal('')),
      packaging: z.string().trim().max(120).optional().or(z.literal('')),
    })
    .optional(),
  quantity: z.number().int().min(1, 'Minimo 1.').max(500, 'Per grandi quantità scrivici.'),
  budget: z.string().trim().max(60).optional().or(z.literal('')),
  desiredDate: z.string().trim().max(20).optional().or(z.literal('')),
  previewMode: z.enum(['grafica', 'modello']).optional().default('grafica'),
  colorPreview: colorHex.optional(),
});

export type ConfigurationInput = z.infer<typeof configurationSchema>;

export const quoteRequestSchema = z.object({
  projectTitle: z.string().trim().min(3, 'Dai un titolo al progetto.').max(120),
  customerName: z.string().trim().min(2, 'Inserisci il nome.').max(80),
  customerEmail: emailSchema,
  customerPhone: z.string().trim().max(40).optional().or(z.literal('')),
  company: z.string().trim().max(120).optional().or(z.literal('')),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
  configuration: configurationSchema,
  attachmentIds: z.array(z.string().uuid()).max(10).optional().default([]),
  privacy: z.literal(true, { errorMap: () => ({ message: 'Accetta la privacy policy.' }) }),
  marketingConsent: z.boolean().optional().default(false),
  /** Idempotency key from the client, prevents duplicate submissions. */
  submissionKey: z.string().uuid(),
});

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;

export const messageSchema = z.object({
  body: z.string().trim().min(1, 'Scrivi un messaggio.').max(4000),
});

export const statusUpdateSchema = z.object({
  status: z.enum([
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
  ]),
  note: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const quoteItemSchema = z.object({
  description: z.string().trim().min(2).max(200),
  quantity: z.number().int().min(1).max(1000),
  unitPriceCents: z.number().int().min(0).max(100_000_000),
});

export const quoteSchema = z.object({
  items: z.array(quoteItemSchema).min(1, 'Aggiungi almeno una voce.'),
  design3dCents: z.number().int().min(0).max(100_000_000).optional().default(0),
  packagingCents: z.number().int().min(0).max(100_000_000).optional().default(0),
  shippingCents: z.number().int().min(0).max(100_000_000).optional().default(0),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
  validityDays: z.number().int().min(1).max(365).optional().default(30),
  vatNote: z.string().trim().max(200).optional().or(z.literal('')),
});

const productRequestBase = {
  productSlug: z.string().trim().min(1, 'Scegli una creazione.').max(120),
  productName: z.string().trim().max(160).optional().or(z.literal('')),
  variant: z.string().trim().max(120).optional().or(z.literal('')),
  color: z.string().trim().max(80).optional().or(z.literal('')),
  size: z.string().trim().max(80).optional().or(z.literal('')),
  customerName: z.string().trim().min(2, 'Inserisci il nome.').max(80),
  customerEmail: emailSchema,
  customerPhone: z.string().trim().max(40).optional().or(z.literal('')),
  privacy: z.literal(true, { errorMap: () => ({ message: 'Accetta la privacy policy.' }) }),
  locale: z.enum(['it', 'en']).optional().default('it'),
  submissionKey: z.string().uuid(),
};

/** Booking request: availability only, never an order. */
export const bookingRequestSchema = z.object({
  ...productRequestBase,
  productId: z.string().uuid().optional().or(z.literal('')),
  quantity: z.number().int().min(1, 'Minimo 1.').max(500, 'Per grandi quantità scrivici.'),
  packaging: z.string().trim().max(160).optional().or(z.literal('')),
  desiredDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Indica una data valida.'),
  notes: z.string().trim().max(2000).optional().or(z.literal('')),
});

export type BookingRequestInput = z.infer<typeof bookingRequestSchema>;

/** Short information request tied to a product page. */
export const informationRequestSchema = z.object({
  ...productRequestBase,
  productId: z.string().uuid().optional().or(z.literal('')),
  message: z.string().trim().min(10, 'Scrivi almeno 10 caratteri.').max(2000),
  /** Honeypot: must stay empty. */
  website: z.string().max(0).optional().or(z.literal('')),
});

export type InformationRequestInput = z.infer<typeof informationRequestSchema>;

export const productFilterSchema = z.object({
  q: z.string().trim().max(120).optional(),
  categoria: z.string().trim().max(80).optional(),
  collezione: z.string().trim().max(80).optional(),
  colore: z.string().trim().max(40).optional(),
  dimensione: z.string().trim().max(40).optional(),
  materiale: z.string().trim().max(40).optional(),
  occasione: z.string().trim().max(40).optional(),
  profumazione: z.string().trim().max(40).optional(),
  stile: z.string().trim().max(40).optional(),
  personalizzabile: z.enum(['si', 'no']).optional(),
  uso: z.enum(['accensione', 'decorativo']).optional(),
  ordina: z.enum(['novita', 'nome', 'nome-desc']).optional().default('novita'),
  pagina: z.coerce.number().int().min(1).max(500).optional().default(1),
  perPagina: z.coerce.number().int().min(1).max(48).optional().default(12),
});
export type ProductFilterInput = z.infer<typeof productFilterSchema>;

/** Upload allow-list (chapter 08, step 8). Contents are verified server-side. */
export const ALLOWED_UPLOAD_MIME = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'model/stl',
  'model/obj',
  'application/octet-stream',
  'model/gltf-binary',
  'model/3mf',
] as const;

export const UPLOAD_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.pdf', '.stl', '.obj', '.3mf', '.glb'] as const;
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

export function uploadProblem(fileName: string, mime: string, size: number): string | null {
  const lower = fileName.toLowerCase();
  if (!UPLOAD_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return 'Estensione non ammessa. Formati: JPG, PNG, WebP, PDF, STL, OBJ, 3MF, GLB.';
  }
  if (!(ALLOWED_UPLOAD_MIME as readonly string[]).includes(mime)) {
    return 'Tipo di file non ammesso.';
  }
  if (size <= 0) return 'Il file è vuoto.';
  if (size > MAX_UPLOAD_BYTES) return 'Il file supera i 15 MB.';
  return null;
}

export const cmsSectionSchema = z.object({
  key: z.string().trim().min(2).max(60),
  titleIt: z.string().trim().max(160),
  titleEn: z.string().trim().max(160),
  bodyIt: z.string().trim().max(2000),
  bodyEn: z.string().trim().max(2000),
  visible: z.boolean(),
  position: z.number().int().min(0).max(999),
});

export const productAdminSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9-]{3,80}$/, 'Usa minuscole, numeri e trattini.'),
  nameIt: z.string().trim().min(2).max(120),
  nameEn: z.string().trim().min(2).max(120),
  shortIt: z.string().trim().min(10).max(300),
  shortEn: z.string().trim().min(10).max(300),
  categorySlug: z.string().trim().min(2).max(80),
  collectionSlug: z.string().trim().max(80).optional().or(z.literal('')),
  priceMode: z.enum(['nascosto', 'fascia', 'indicativo']),
  priceCents: z.number().int().min(0).max(100_000_000).nullable().optional(),
  customizable: z.boolean(),
  isConcept: z.boolean(),
  isNew: z.boolean(),
  isFeatured: z.boolean(),
  published: z.boolean(),
});
