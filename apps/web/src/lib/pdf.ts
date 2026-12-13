import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

/**
 * PDF documents: project sheet and quote.
 * The approved master logo is embedded as a PNG export of the original SVG —
 * the vector geometry is never redrawn here.
 */

const A4 = { width: 595.28, height: 841.89 };
const MARGIN = 54;
const bone = rgb(0.98, 0.96, 0.914);
const bosco = rgb(0.125, 0.239, 0.196);
const oro = rgb(0.78, 0.651, 0.42);
const testo = rgb(0.16, 0.176, 0.161);
const muto = rgb(0.43, 0.455, 0.424);

interface Ctx {
  doc: PDFDocument;
  page: PDFPage;
  regular: PDFFont;
  bold: PDFFont;
  italic: PDFFont;
  y: number;
  pageNumber: number;
}

async function logoBytes(): Promise<Buffer | null> {
  try {
    return await fs.readFile(path.join(process.cwd(), 'public', 'brand', 'logo-celestyria-1600.png'));
  } catch {
    return null;
  }
}

async function createDoc(): Promise<Ctx> {
  const doc = await PDFDocument.create();
  doc.setTitle('CELESTYRIA');
  doc.setAuthor('CELESTYRIA — Cera delle Meraviglie');
  doc.setCreator('CELESTYRIA');
  const page = doc.addPage([A4.width, A4.height]);
  const regular = await doc.embedFont(StandardFonts.TimesRoman);
  const bold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const italic = await doc.embedFont(StandardFonts.TimesRomanItalic);
  return { doc, page, regular, bold, italic, y: A4.height - MARGIN, pageNumber: 1 };
}

async function drawHeader(ctx: Ctx, label: string): Promise<void> {
  const logo = await logoBytes();
  if (logo) {
    try {
      const image = await ctx.doc.embedPng(logo);
      const width = 132;
      const height = (image.height / image.width) * width;
      ctx.page.drawImage(image, {
        x: (A4.width - width) / 2,
        y: ctx.y - height + 8,
        width,
        height,
      });
      ctx.y -= height + 6;
    } catch {
      /* fall back to text wordmark below */
    }
  } else {
    ctx.page.drawText('CELESTYRIA', { x: MARGIN, y: ctx.y, size: 22, font: ctx.regular, color: bosco });
    ctx.y -= 28;
  }

  ctx.page.drawText(label.toUpperCase(), {
    x: MARGIN,
    y: ctx.y,
    size: 8.5,
    font: ctx.regular,
    color: oro,
  });
  ctx.y -= 14;
  ctx.page.drawLine({
    start: { x: MARGIN, y: ctx.y },
    end: { x: A4.width - MARGIN, y: ctx.y },
    thickness: 0.6,
    color: oro,
  });
  ctx.y -= 26;
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let current = '';
    for (const word of paragraph.split(/\s+/)) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawText(
  ctx: Ctx,
  text: string,
  options: { size?: number; font?: PDFFont; color?: typeof testo; indent?: number; gap?: number; maxWidth?: number } = {},
): void {
  const size = options.size ?? 10.5;
  const font = options.font ?? ctx.regular;
  const color = options.color ?? testo;
  const indent = options.indent ?? MARGIN;
  const maxWidth = options.maxWidth ?? A4.width - MARGIN * 2 - (indent - MARGIN);
  for (const line of wrap(text, font, size, maxWidth)) {
    if (ctx.y < MARGIN + 60) return;
    ctx.page.drawText(line, { x: indent, y: ctx.y, size, font, color });
    ctx.y -= size + 4;
  }
  ctx.y -= options.gap ?? 0;
}

function drawFields(ctx: Ctx, rows: Array<[string, string]>): void {
  const labelWidth = 118;
  const size = 9.5;
  for (const [label, value] of rows) {
    if (!value) continue;
    if (ctx.y < MARGIN + 70) return;
    const lines = wrap(value, ctx.regular, size, A4.width - MARGIN * 2 - labelWidth);
    ctx.page.drawText(label.toUpperCase(), {
      x: MARGIN,
      y: ctx.y,
      size: 7.2,
      font: ctx.regular,
      color: oro,
    });
    let firstLine = true;
    for (const line of lines) {
      ctx.page.drawText(line, {
        x: MARGIN + labelWidth,
        y: firstLine ? ctx.y : ctx.y - 0,
        size,
        font: ctx.regular,
        color: testo,
      });
      firstLine = false;
      ctx.y -= size + 3.5;
      if (!firstLine && ctx.y < MARGIN + 70) break;
    }
    ctx.y -= 3.5;
  }
}

function drawFooter(ctx: Ctx, note: string): void {
  ctx.page.drawLine({
    start: { x: MARGIN, y: MARGIN - 6 },
    end: { x: A4.width - MARGIN, y: MARGIN - 6 },
    thickness: 0.5,
    color: rgb(0.82, 0.79, 0.72),
  });
  ctx.page.drawText('CELESTYRIA — Cera delle Meraviglie · Developed by The Viking of the Web', {
    x: MARGIN,
    y: MARGIN - 20,
    size: 7.5,
    font: ctx.regular,
    color: muto,
  });
  ctx.page.drawText(note, { x: MARGIN, y: MARGIN - 31, size: 7, font: ctx.italic, color: muto });
}

function safe(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export interface ProjectSheetInput {
  code: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  company?: string | null;
  projectTitle: string;
  notes?: string | null;
  createdAt: Date;
  configuration: Record<string, unknown>;
  status?: string;
}

export async function buildProjectSheet(input: ProjectSheetInput): Promise<Uint8Array> {
  const ctx = await createDoc();
  await drawHeader(ctx, 'Scheda progetto');

  drawText(ctx, input.projectTitle, { size: 20, font: ctx.bold, color: bosco, gap: 2 });
  drawText(ctx, `Codice progetto ${input.code} · ${input.createdAt.toLocaleDateString('it-IT')}`, {
    size: 9,
    color: muto,
    font: ctx.italic,
    gap: 10,
  });

  drawText(ctx, 'Cliente', { size: 11, font: ctx.bold, color: bosco, gap: 4 });
  drawFields(ctx, [
    ['Nome', input.customerName],
    ['Email', input.customerEmail],
    ['Telefono', safe(input.customerPhone)],
    ['Azienda', safe(input.company)],
  ]);

  ctx.y -= 6;
  drawText(ctx, 'Configurazione', { size: 11, font: ctx.bold, color: bosco, gap: 4 });
  const config = input.configuration;
  const personalization = (config.personalization ?? {}) as Record<string, unknown>;
  drawFields(ctx, [
    ['Forma', safe(config.shape)],
    ['Note forma', safe(config.shapeNotes)],
    ['Dimensioni', safe(config.sizeCm) || safe(config.sizePreset)],
    ['Materiale', safe(config.material)],
    ['Colori', safe(config.waxColors)],
    ['Profumazioni', safe(config.fragrances)],
    ['Uso', safe(config.usage)],
    ['Nome', safe(personalization.name)],
    ['Iniziali', safe(personalization.initials)],
    ['Dedica', safe(personalization.dedication)],
    ['Data', safe(personalization.date)],
    ['Tema', safe(personalization.theme)],
    ['Occasione', safe(personalization.occasion)],
    ['Decorazioni', safe(personalization.decorations)],
    ['Confezione', safe(personalization.packaging)],
    ['Quantità', safe(config.quantity)],
    ['Budget', safe(config.budget)],
    ['Data desiderata', safe(config.desiredDate)],
  ]);

  if (input.notes) {
    ctx.y -= 6;
    drawText(ctx, 'Note', { size: 11, font: ctx.bold, color: bosco, gap: 4 });
    drawText(ctx, input.notes, { size: 9.5, gap: 8 });
  }

  // Disclaimer box
  const boxHeight = 58;
  const boxY = Math.max(MARGIN + 6, ctx.y - boxHeight);
  ctx.page.drawRectangle({
    x: MARGIN,
    y: boxY,
    width: A4.width - MARGIN * 2,
    height: boxHeight,
    color: bone,
    borderColor: rgb(0.87, 0.84, 0.77),
    borderWidth: 0.6,
  });
  const before = ctx.y;
  ctx.y = boxY + boxHeight - 16;
  drawText(
    ctx,
    'Documento non vincolante. La presente scheda illustra una richiesta di progetto e non costituisce ordine, contratto né garanzia di realizzabilità. Fattibilità, tempi, materiali e costi saranno confermati dall’atelier dopo la valutazione tecnica.',
    { size: 8, color: muto, maxWidth: A4.width - MARGIN * 2 - 24, indent: MARGIN + 12 },
  );
  ctx.y = before;

  drawFooter(ctx, 'Anteprima concettuale: le immagini del catalogo sono generate con IA e non rappresentano prodotti reali.');
  return ctx.doc.save();
}

export interface QuotePdfInput {
  code: string;
  version: number;
  createdAt: Date;
  validUntil: Date | null;
  customerName: string;
  customerEmail: string;
  company?: string | null;
  projectTitle: string;
  items: Array<{ description: string; quantity: number; unitPriceCents: number }>;
  design3dCents: number;
  packagingCents: number;
  shippingCents: number;
  notes?: string | null;
  vatNote?: string | null;
}

function money(cents: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}

export async function buildQuotePdf(input: QuotePdfInput): Promise<Uint8Array> {
  const ctx = await createDoc();
  await drawHeader(ctx, 'Preventivo');

  drawText(ctx, `Preventivo ${input.code} · rev. ${input.version}`, { size: 19, font: ctx.bold, color: bosco, gap: 2 });
  drawText(
    ctx,
    `Data ${input.createdAt.toLocaleDateString('it-IT')}${input.validUntil ? ` · valido fino al ${input.validUntil.toLocaleDateString('it-IT')}` : ''}`,
    { size: 9, color: muto, font: ctx.italic, gap: 12 },
  );

  drawFields(ctx, [
    ['Cliente', input.customerName],
    ['Email', input.customerEmail],
    ['Azienda', safe(input.company)],
    ['Progetto', input.projectTitle],
  ]);

  ctx.y -= 10;
  const tableTop = ctx.y;
  ctx.page.drawRectangle({ x: MARGIN, y: tableTop - 4, width: A4.width - MARGIN * 2, height: 1, color: oro });
  ctx.page.drawText('DESCRIZIONE', { x: MARGIN, y: tableTop - 16, size: 7, font: ctx.regular, color: oro });
  ctx.page.drawText('Q.TÀ', { x: 400, y: tableTop - 16, size: 7, font: ctx.regular, color: oro });
  ctx.page.drawText('UNITARIO', { x: 435, y: tableTop - 16, size: 7, font: ctx.regular, color: oro });
  ctx.page.drawText('TOTALE', { x: 500, y: tableTop - 16, size: 7, font: ctx.regular, color: oro });
  ctx.y = tableTop - 30;

  let subtotal = 0;
  for (const item of input.items) {
    const lineTotal = item.quantity * item.unitPriceCents;
    subtotal += lineTotal;
    const lines = wrap(item.description, ctx.regular, 9.5, 250);
    ctx.page.drawText(lines[0] ?? '', { x: MARGIN, y: ctx.y, size: 9.5, font: ctx.regular, color: testo });
    ctx.page.drawText(String(item.quantity), { x: 405, y: ctx.y, size: 9.5, font: ctx.regular, color: testo });
    ctx.page.drawText(money(item.unitPriceCents), { x: 435, y: ctx.y, size: 9.5, font: ctx.regular, color: testo });
    ctx.page.drawText(money(lineTotal), { x: 500, y: ctx.y, size: 9.5, font: ctx.regular, color: testo });
    ctx.y -= 14;
    for (const extra of lines.slice(1)) {
      ctx.page.drawText(extra, { x: MARGIN, y: ctx.y, size: 9, font: ctx.regular, color: muto });
      ctx.y -= 12;
    }
  }

  const total = subtotal + input.design3dCents + input.packagingCents + input.shippingCents;
  ctx.y -= 4;
  ctx.page.drawLine({ start: { x: 330, y: ctx.y + 8 }, end: { x: A4.width - MARGIN, y: ctx.y + 8 }, thickness: 0.5, color: rgb(0.85, 0.82, 0.75) });

  const rows: Array<[string, string]> = [
    ['Imponibile voci', money(subtotal)],
    ['Progettazione 3D', money(input.design3dCents)],
    ['Confezione', money(input.packagingCents)],
    ['Spedizione indicativa', money(input.shippingCents)],
  ];
  for (const [label, value] of rows) {
    ctx.page.drawText(label, { x: 330, y: ctx.y - 8, size: 9, font: ctx.regular, color: muto });
    ctx.page.drawText(value, { x: 500, y: ctx.y - 8, size: 9, font: ctx.regular, color: testo });
    ctx.y -= 15;
  }
  ctx.page.drawText('TOTALE INDICATIVO', { x: 330, y: ctx.y - 8, size: 9, font: ctx.bold, color: bosco });
  ctx.page.drawText(money(total), { x: 500, y: ctx.y - 8, size: 11, font: ctx.bold, color: bosco });
  ctx.y -= 30;

  if (input.vatNote) drawText(ctx, input.vatNote, { size: 8.5, color: muto, gap: 6 });
  if (input.notes) {
    drawText(ctx, 'Note', { size: 10.5, font: ctx.bold, color: bosco, gap: 3 });
    drawText(ctx, input.notes, { size: 9, gap: 8 });
  }

  drawText(
    ctx,
    'Documento indicativo e non vincolante: non è un ordine, non attiva pagamenti e non impegna l’atelier. Prezzi, tempi e fattibilità sono confermati dopo la valutazione tecnica. Dati fiscali dell’azienda saranno inseriti prima del lancio commerciale.',
    { size: 8, color: muto, gap: 4 },
  );

  drawFooter(ctx, 'Preventivo generato dall’atelier CELESTYRIA.');
  return ctx.doc.save();
}
