import type { BuildingTypeId } from '../core/types';
import { BUILDINGS } from '../config/buildings';
import { TILE_H, TILE_W } from '../world/grid';

/**
 * Procedural isometric art. Every building is drawn from original modular
 * parts (plinth, walls, columns, tiered roofs, ornaments) so upgrades change
 * the silhouette, not just the colour. No third-party assets are used.
 */

type Ctx = CanvasRenderingContext2D;

const HW = TILE_W / 2;
const HH = TILE_H / 2;
export const ART_SCALE = 1.5;
const MAX_HEIGHT = 250;

export const TERRAIN_COLORS = {
  grass: ['#78b958', '#70b150', '#81c161'],
  water: ['#2f8fae', '#2b85a4', '#379cba'],
  forest: ['#508f43', '#48853c', '#5a9a4a'],
  rock: ['#9a9384', '#918a7b', '#a49d8e'],
  void: ['#14243D'],
};

const PALETTE = {
  wood: '#9a6438',
  woodDark: '#6b4423',
  woodLight: '#b8834f',
  plaster: '#efe2c6',
  plasterDark: '#d9c9a8',
  stone: '#bcb4a2',
  stoneDark: '#948c7b',
  stoneLight: '#d6cfbd',
  tileGreen: '#2f8f7a',
  tileGreenDark: '#1f6b5b',
  tileBlue: '#2f6d9e',
  tileBlueDark: '#22547c',
  gold: '#FFC83D',
  goldDark: '#c79a24',
  red: '#E53935',
  redDark: '#a82724',
  jade: '#20C997',
  ivory: '#FFF4DC',
  shadow: 'rgba(16,30,50,0.26)',
  sakura: '#FF92BA',
  sakuraLight: '#ffc0d6',
  water: '#3fb9cf',
  soil: '#a97b4a',
  thatch: '#8a6a3f',
  bamboo: '#73C947',
  ink: '#2a2118',
};

export interface PaintedSprite {
  canvas: HTMLCanvasElement;
  /** Sprite origin as a fraction of the canvas (points at the plot centre). */
  originX: number;
  originY: number;
}

/* ---------------------------------------------------------------- */
/* Colour helpers                                                    */
/* ---------------------------------------------------------------- */

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl
    .toString(16)
    .padStart(2, '0')}`;
}

function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/* ---------------------------------------------------------------- */
/* Geometry helpers                                                  */
/* ---------------------------------------------------------------- */

interface P {
  x: number;
  y: number;
}

const iso = (gx: number, gy: number, z = 0): P => ({ x: (gx - gy) * HW, y: (gx + gy) * HH - z });

function poly(ctx: Ctx, pts: P[], fill: string | CanvasGradient, stroke?: string, width = 1): void {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

function diamondPts(w: number, h: number, z = 0, cx = 0, cy = 0): P[] {
  return [
    iso(cx - w / 2, cy - h / 2, z),
    iso(cx + w / 2, cy - h / 2, z),
    iso(cx + w / 2, cy + h / 2, z),
    iso(cx - w / 2, cy + h / 2, z),
  ];
}

interface BoxPalette {
  left: string;
  right: string;
  top: string;
  line?: string;
}

function wallGradient(ctx: Ctx, a: P, b: P, color: string): CanvasGradient {
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, mix(color, '#ffffff', 0.16));
  g.addColorStop(1, mix(color, '#000000', 0.2));
  return g;
}

function box(
  ctx: Ctx,
  cx: number,
  cy: number,
  w: number,
  h: number,
  z: number,
  height: number,
  palette: BoxPalette,
): void {
  const topZ = z + height;
  const rightTopA = iso(cx + w / 2, cy - h / 2, topZ);
  const rightTopB = iso(cx + w / 2, cy + h / 2, topZ);
  const rightBotB = iso(cx + w / 2, cy + h / 2, z);
  const rightBotA = iso(cx + w / 2, cy - h / 2, z);
  poly(ctx, [rightTopA, rightTopB, rightBotB, rightBotA], wallGradient(ctx, rightTopA, rightBotB, palette.right), rgba('#1b1208', 0.22));

  const leftTopA = iso(cx + w / 2, cy + h / 2, topZ);
  const leftTopB = iso(cx - w / 2, cy + h / 2, topZ);
  const leftBotB = iso(cx - w / 2, cy + h / 2, z);
  const leftBotA = iso(cx + w / 2, cy + h / 2, z);
  poly(ctx, [leftTopA, leftTopB, leftBotB, leftBotA], wallGradient(ctx, leftTopA, leftBotA, palette.left), rgba('#1b1208', 0.22));

  poly(ctx, diamondPts(w, h, topZ, cx, cy), palette.top, rgba('#1b1208', 0.18));
}

/** A window on the right (south-east) wall. */
function windowRight(ctx: Ctx, cx: number, cy: number, w: number, h: number, z: number, gy: number, ww: number, wh: number, lit = true): void {
  const pts = [
    iso(cx + w / 2, cy + gy - ww / 2, z + wh),
    iso(cx + w / 2, cy + gy + ww / 2, z + wh),
    iso(cx + w / 2, cy + gy + ww / 2, z),
    iso(cx + w / 2, cy + gy - ww / 2, z),
  ];
  poly(ctx, pts, lit ? rgba('#FFD98A', 0.95) : '#3a2a1b', rgba('#3a2416', 0.5));
}

function windowLeft(ctx: Ctx, cx: number, cy: number, w: number, h: number, z: number, gx: number, ww: number, wh: number): void {
  const pts = [
    iso(cx + gx - ww / 2, cy + h / 2, z + wh),
    iso(cx + gx + ww / 2, cy + h / 2, z + wh),
    iso(cx + gx + ww / 2, cy + h / 2, z),
    iso(cx + gx - ww / 2, cy + h / 2, z),
  ];
  poly(ctx, pts, rgba('#FFD98A', 0.9), rgba('#3a2416', 0.5));
}

function door(ctx: Ctx, cx: number, cy: number, w: number, h: number, z: number, gy: number, dw = 0.34, dh = 16): void {
  const pts = [
    iso(cx + w / 2, cy + gy - dw / 2, z + dh),
    iso(cx + w / 2, cy + gy + dw / 2, z + dh),
    iso(cx + w / 2, cy + gy + dw / 2, z),
    iso(cx + w / 2, cy + gy - dw / 2, z),
  ];
  poly(ctx, pts, '#4a2f1c', rgba('#2a170c', 0.6));
  const trim = [
    iso(cx + w / 2, cy + gy - dw / 2 - 0.03, z + dh + 3),
    iso(cx + w / 2, cy + gy + dw / 2 + 0.03, z + dh + 3),
    iso(cx + w / 2, cy + gy + dw / 2 + 0.03, z + dh),
    iso(cx + w / 2, cy + gy - dw / 2 - 0.03, z + dh),
  ];
  poly(ctx, trim, PALETTE.gold);
}

/* ---------------------------------------------------------------- */
/* Roofs                                                             */
/* ---------------------------------------------------------------- */

interface RoofOptions {
  cx?: number;
  cy?: number;
  w: number;
  h: number;
  z: number;
  rise: number;
  overhang: number;
  color: string;
  ridge?: 'gold' | 'jade' | 'red' | 'none';
  lanterns?: number;
  finial?: boolean;
  sag?: number;
}

function roof(ctx: Ctx, o: RoofOptions): void {
  const cx = o.cx ?? 0;
  const cy = o.cy ?? 0;
  const ow = o.w + o.overhang * 2;
  const oh = o.h + o.overhang * 2;
  const z = o.z;
  const sag = o.sag ?? 4;

  const A = iso(cx - ow / 2, cy - oh / 2, z);
  const B = iso(cx + ow / 2, cy - oh / 2, z);
  const C = iso(cx + ow / 2, cy + oh / 2, z);
  const D = iso(cx - ow / 2, cy + oh / 2, z);

  const rl = Math.max(0.06, (ow - oh) / 2 + 0.12);
  const R1 = iso(cx - rl, cy, z + o.rise);
  const R2 = iso(cx + rl, cy, z + o.rise);

  const dark = mix(o.color, '#000000', 0.34);
  const mid = mix(o.color, '#000000', 0.12);
  const light = mix(o.color, '#ffffff', 0.1);

  const edge = (p1: P, p2: P, amount: number) => {
    ctx.quadraticCurveTo((p1.x + p2.x) / 2, (p1.y + p2.y) / 2 + amount, p2.x, p2.y);
  };

  // Back faces.
  ctx.beginPath();
  ctx.moveTo(A.x, A.y);
  edge(A, B, sag * 0.6);
  ctx.lineTo(R2.x, R2.y);
  ctx.lineTo(R1.x, R1.y);
  ctx.closePath();
  ctx.fillStyle = dark;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(D.x, D.y);
  edge(D, A, sag * 0.6);
  ctx.lineTo(R1.x, R1.y);
  ctx.closePath();
  ctx.fillStyle = mix(o.color, '#000000', 0.26);
  ctx.fill();

  // Front faces with tile texture. A hipped roof has a triangular hip at the
  // B-C end and a trapezoid on the C-D side that runs up to the whole ridge
  // (R1-R2). Drawing that side as a triangle leaves a wedge-shaped hole, which
  // used to show the plaster wall through the roof.
  const drawFace = (start: P, end: P, ridgeNear: P, ridgeFar: P, color: string) => {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    edge(start, end, sag);
    ctx.lineTo(ridgeNear.x, ridgeNear.y);
    ctx.lineTo(ridgeFar.x, ridgeFar.y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = rgba('#08150f', 0.16);
    ctx.lineWidth = 0.8;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const ex = start.x + (end.x - start.x) * t;
      const ey = start.y + (end.y - start.y) * t + sag * 0.6 * Math.sin(Math.PI * t);
      const rx = ridgeNear.x + (ridgeFar.x - ridgeNear.x) * t;
      const ry = ridgeNear.y + (ridgeFar.y - ridgeNear.y) * t;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  };

  drawFace(B, C, R2, R2, light);
  // Front-left trapezoid: C -> D along the eave, then up to the ridge end at D
  // (R1) and across to R2. Reversing those two ridge points folds the quad and
  // leaves a wall-coloured triangular gap in the roof.
  drawFace(C, D, R1, R2, mid);

  // Eave lip.
  ctx.beginPath();
  ctx.moveTo(B.x, B.y);
  edge(B, C, sag);
  ctx.strokeStyle = rgba('#101a12', 0.35);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(C.x, C.y);
  edge(C, D, sag);
  ctx.stroke();

  // Ridge line and finials.
  if (rl > 0.2) {
    ctx.beginPath();
    ctx.moveTo(R1.x, R1.y);
    ctx.lineTo(R2.x, R2.y);
    ctx.strokeStyle = o.ridge === 'gold' ? PALETTE.gold : o.ridge === 'jade' ? PALETTE.jade : rgba('#1b1208', 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (o.finial) {
    const top = { x: (R1.x + R2.x) / 2, y: (R1.y + R2.y) / 2 };
    ctx.beginPath();
    ctx.arc(top.x, top.y - 4, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.gold;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - 6);
    ctx.lineTo(top.x, top.y - 14);
    ctx.strokeStyle = PALETTE.goldDark;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Hanging lanterns.
  const lanternCount = o.lanterns ?? 0;
  if (lanternCount > 0) {
    lantern(ctx, C.x - 6, C.y + 5, 0.8);
    if (lanternCount > 1) lantern(ctx, B.x + 4, B.y + 5, 0.75);
    if (lanternCount > 2) lantern(ctx, D.x + 4, D.y - 2, 0.7);
  }
}

/* ---------------------------------------------------------------- */
/* Small props                                                       */
/* ---------------------------------------------------------------- */

function lantern(ctx: Ctx, x: number, y: number, scale = 1, glow = true): void {
  if (glow) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, 18 * scale);
    g.addColorStop(0, rgba('#FFD070', 0.55));
    g.addColorStop(1, rgba('#FFD070', 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 18 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath();
  ctx.ellipse(x, y, 4 * scale, 5.6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(x - 3.4 * scale, y - 6.4 * scale, 6.8 * scale, 1.6 * scale);
  ctx.fillRect(x - 3.4 * scale, y + 4.6 * scale, 6.8 * scale, 1.4 * scale);
}

function banner(ctx: Ctx, x: number, y: number, height: number, color: string): void {
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - height);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - height);
  ctx.quadraticCurveTo(x + 9, y - height + 3, x + 12, y - height + 1);
  ctx.lineTo(x + 10, y - height + 13);
  ctx.quadraticCurveTo(x + 5, y - height + 12, x, y - height + 14);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(x + 6, y - height + 6, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

function treeSakura(ctx: Ctx, x: number, y: number, scale = 1): void {
  ctx.strokeStyle = '#6b4a30';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 3 * scale, y - 12 * scale, x, y - 22 * scale);
  ctx.stroke();
  const blobs: [number, number, number][] = [
    [0, -28, 12],
    [-10, -24, 9],
    [10, -24, 9],
    [-5, -34, 8],
    [6, -33, 7],
  ];
  blobs.forEach(([bx, by, r], i) => {
    const g = ctx.createRadialGradient(x + bx * scale - r * 0.3, y + by * scale - r * 0.3, 1, x + bx * scale, y + by * scale, r * scale);
    g.addColorStop(0, i % 2 ? PALETTE.sakuraLight : '#ffb3cd');
    g.addColorStop(1, '#e2739c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x + bx * scale, y + by * scale, r * scale, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = rgba('#FFD9E6', 0.5);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + (i - 2) * 8 * scale, y + 2, 1.6 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function treeAt(ctx: Ctx, p: P, scale = 1): void {
  treeSakura(ctx, p.x, p.y, scale);
}

function treePine(ctx: Ctx, x: number, y: number, scale = 1): void {
  ctx.strokeStyle = '#5a3a24';
  ctx.lineWidth = 2.4 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 20 * scale);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const yy = y - (10 + i * 6) * scale;
    const rr = (11 - i * 2.2) * scale;
    ctx.beginPath();
    ctx.moveTo(x - rr, yy);
    ctx.quadraticCurveTo(x, yy - 10 * scale, x + rr, yy);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? '#2f7d46' : '#3b9455';
    ctx.fill();
  }
}

function treeBamboo(ctx: Ctx, x: number, y: number, scale = 1): void {
  for (let i = 0; i < 3; i++) {
    const bx = x + (i - 1) * 4 * scale;
    const top = y - (24 + i * 4) * scale;
    ctx.strokeStyle = '#7cbf4d';
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.lineTo(bx + (i - 1) * 2, top);
    ctx.stroke();
    ctx.fillStyle = '#8fd45f';
    for (let l = 0; l < 3; l++) {
      const ly = top + l * 6 * scale;
      ctx.beginPath();
      ctx.ellipse(bx - 4 * scale, ly, 4.5 * scale, 1.8 * scale, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function rockProp(ctx: Ctx, x: number, y: number, scale = 1): void {
  poly(
    ctx,
    [
      { x: x - 10 * scale, y: y },
      { x: x - 5 * scale, y: y - 10 * scale },
      { x: x + 4 * scale, y: y - 11 * scale },
      { x: x + 10 * scale, y: y - 2 * scale },
      { x: x + 5 * scale, y: y + 2 * scale },
    ],
    '#8f8878',
    '#6e685b',
  );
  poly(
    ctx,
    [
      { x: x - 5 * scale, y: y - 10 * scale },
      { x: x + 4 * scale, y: y - 11 * scale },
      { x: x + 1 * scale, y: y - 5 * scale },
    ],
    '#b3ab99',
  );
}

function plot(ctx: Ctx, w: number, h: number, fill: string, border: string): void {
  poly(ctx, diamondPts(w, h, 0), fill, border, 1.2);
  ctx.strokeStyle = rgba(border, 0.35);
  ctx.lineWidth = 0.8;
  for (let i = -Math.ceil(h / 2) + 1; i < h / 2; i++) {
    const a = iso(-w / 2, i);
    const b = iso(w / 2, i);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

function shadow(ctx: Ctx, w: number, h: number): void {
  const radiusX = (w + h) * HW * 0.42;
  const radiusY = (w + h) * HH * 0.42 + 6;
  const g = ctx.createRadialGradient(4, 6, 2, 0, 4, radiusX);
  g.addColorStop(0, 'rgba(16,30,50,0.34)');
  g.addColorStop(0.6, 'rgba(16,30,50,0.16)');
  g.addColorStop(1, 'rgba(16,30,50,0)');
  ctx.save();
  ctx.translate(8, 10);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stoneSteps(ctx: Ctx, cx: number, cy: number, w: number, z: number): void {
  for (let i = 0; i < 3; i++) {
    const sw = w * (0.68 - i * 0.06);
    const offset = 0.28 - i * 0.1;
    box(ctx, cx, cy + offset, sw, 0.16, z - i * 3, 3, {
      left: PALETTE.stoneLight,
      right: PALETTE.stone,
      top: mix(PALETTE.stoneLight, '#ffffff', 0.15),
    });
  }
}

function tierColor(lv: number): string {
  if (lv >= 10) return '#d9a92b';
  if (lv >= 8) return PALETTE.tileBlue;
  if (lv >= 6) return mix(PALETTE.tileGreen, PALETTE.tileBlue, 0.45);
  if (lv >= 3) return PALETTE.tileGreen;
  return PALETTE.thatch;
}

function wallColors(base: string): BoxPalette {
  return {
    left: mix(base, '#ffffff', 0.08),
    right: mix(base, '#000000', 0.1),
    top: mix(base, '#ffffff', 0.2),
  };
}

/* ---------------------------------------------------------------- */
/* Buildings                                                         */
/* ---------------------------------------------------------------- */

function paintPalace(ctx: Ctx, lv: number): void {
  const stories = lv >= 9 ? 3 : lv >= 5 ? 2 : 1;
  const roofColor = tierColor(lv);
  const walls = wallColors(mix(PALETTE.plaster, '#f7edd2', 0.4));

  plot(ctx, 4, 4, '#d3c7aa', '#b2a487');
  // Courtyard walls.
  box(ctx, 0, 1.62, 3.2, 0.14, 0, 12, wallColors('#c8b394'));
  box(ctx, -1.6, 0.2, 0.14, 2.9, 0, 12, wallColors('#c8b394'));
  box(ctx, 1.6, 0.2, 0.14, 2.9, 0, 12, wallColors('#c8b394'));
  if (lv >= 3) {
    box(ctx, -1.05, 1.62, 0.42, 0.42, 0, 26, wallColors('#c8b394'));
    box(ctx, 1.05, 1.62, 0.42, 0.42, 0, 26, wallColors('#c8b394'));
    roof(ctx, { cx: -1.05, cy: 1.62, w: 0.42, h: 0.42, z: 26, rise: 10, overhang: 0.12, color: roofColor, lanterns: 1 });
    roof(ctx, { cx: 1.05, cy: 1.62, w: 0.42, h: 0.42, z: 26, rise: 10, overhang: 0.12, color: roofColor, lanterns: 1 });
  }

  // Stone platform and stairs.
  box(ctx, 0, -0.1, 2.9, 2.3, 0, 12, {
    left: mix(PALETTE.stone, '#ffffff', 0.1),
    right: mix(PALETTE.stone, '#000000', 0.12),
    top: PALETTE.stoneLight,
  });
  stoneSteps(ctx, 0, 1.12, 1.6, 0);

  // Lower hall: lower and wider than the roof so the walls stay readable.
  const hallZ = 12;
  const hallHeight = 24;
  box(ctx, 0, -0.05, 2.5, 1.5, hallZ, hallHeight, walls);
  door(ctx, 0, -0.05, 2.5, 1.5, hallZ, 0.0, 0.46, 17);
  windowRight(ctx, 0, -0.05, 2.5, 1.5, hallZ + 5, -0.42, 0.34, 7);
  windowRight(ctx, 0, -0.05, 2.5, 1.5, hallZ + 5, 0.46, 0.34, 7);
  windowLeft(ctx, 0, -0.05, 2.5, 1.5, hallZ + 5, -0.5, 0.3, 7);
  // Columns.
  for (let i = -2; i <= 2; i++) {
    box(ctx, i * 0.48, 0.72, 0.1, 0.1, hallZ, hallHeight, wallColors('#b5432f'));
  }
  if (lv >= 4) {
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.4;
    const a = iso(-1.2, 0.7, hallZ + hallHeight);
    const b = iso(1.2, 0.7, hallZ + hallHeight);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  let roofZ = hallZ + hallHeight;
  if (stories > 1) {
    roof(ctx, { w: 2.7, h: 2.0, z: roofZ, rise: 13, overhang: 0.34, color: roofColor, ridge: lv >= 4 ? 'gold' : 'none', sag: 3 });
    roofZ += 8;
    box(ctx, 0, -0.2, 1.7, 1.2, roofZ, 22, walls);
    windowRight(ctx, 0, -0.2, 1.7, 1.2, roofZ + 5, 0, 0.28, 7);
    roofZ += 22;
  }
  if (stories > 2) {
    roof(ctx, { w: 2.1, h: 1.55, z: roofZ, rise: 13, overhang: 0.4, color: roofColor, ridge: 'gold', sag: 3, lanterns: 2 });
    roofZ += 9;
    box(ctx, 0, -0.2, 1.25, 0.95, roofZ, 18, walls);
    roofZ += 18;
  }

  roof(ctx, {
    w: stories > 1 ? 2.1 : 2.35,
    h: stories > 1 ? 1.5 : 1.55,
    z: roofZ,
    rise: 17 + lv * 0.7,
    overhang: 0.34,
    color: roofColor,
    ridge: lv >= 3 ? 'gold' : 'none',
    lanterns: lv >= 2 ? 3 : 0,
    finial: lv >= 3,
    sag: 3,
  });

  // Wings and towers for higher tiers.
  if (lv >= 3) {
    for (const side of [-1, 1]) {
      box(ctx, side * 1.42, -0.75, 0.75, 1.1, 0, 20, walls);
      roof(ctx, { cx: side * 1.42, cy: -0.75, w: 0.75, h: 1.1, z: 20, rise: 12, overhang: 0.22, color: roofColor, ridge: 'none', lanterns: 1, sag: 2 });
    }
  }
  if (lv >= 5) {
    for (const side of [-1, 1]) {
      box(ctx, side * 1.42, 0.9, 0.55, 0.55, 0, 30, wallColors(mix(PALETTE.plaster, '#e8d6b0', 0.3)));
      roof(ctx, { cx: side * 1.42, cy: 0.9, w: 0.55, h: 0.55, z: 30, rise: 14, overhang: 0.16, color: roofColor, ridge: 'gold', lanterns: 1, sag: 2 });
    }
  }

  // Courtyard life.
  treeAt(ctx, iso(-1.3, 1.45), 0.7);
  if (lv >= 4) treeAt(ctx, iso(1.28, 1.2), 0.8);
  banner(ctx, iso(-1.55, 0.35).x, iso(-1.55, 0.35).y, 46, PALETTE.red);
  banner(ctx, iso(1.55, 0.35).x, iso(1.55, 0.35).y, 42, PALETTE.red);
  if (lv >= 3) {
    lantern(ctx, iso(-0.72, 1.42).x, iso(-0.72, 1.42).y - 8, 1);
    lantern(ctx, iso(0.72, 1.42).x, iso(0.72, 1.42).y - 8, 1);
  }
}

function paintHouse(ctx: Ctx, lv: number): void {
  const roofColor = lv >= 5 ? PALETTE.tileGreen : lv >= 3 ? '#4f7f6a' : PALETTE.thatch;
  const walls = wallColors(lv >= 4 ? '#e6d4b2' : PALETTE.woodLight);

  plot(ctx, 2, 2, lv >= 3 ? '#bfae8e' : '#a8875f', '#8d7350');
  if (lv >= 2) {
    box(ctx, 0, 0.78, 1.35, 0.1, 0, 8, wallColors('#c9b08b'));
    box(ctx, -0.65, 0.2, 0.1, 1.0, 0, 8, wallColors('#c9b08b'));
  }
  const baseZ = lv >= 3 ? 6 : 0;
  if (baseZ) {
    box(ctx, 0, 0, 1.2, 1.0, 0, baseZ, {
      left: PALETTE.stoneLight,
      right: PALETTE.stone,
      top: PALETTE.stoneLight,
    });
  }
  box(ctx, 0, 0, 1.1, 0.95, baseZ, 20, walls);
  door(ctx, 0, 0, 1.1, 0.95, baseZ, 0, 0.26, 13);
  windowRight(ctx, 0, 0, 1.1, 0.95, baseZ + 7, -0.28, 0.2, 6);
  if (lv >= 2) windowLeft(ctx, 0, 0, 1.1, 0.95, baseZ + 7, 0.22, 0.18, 6);
  let roofZ = baseZ + 20;
  roof(ctx, { w: 1.2, h: 1.05, z: roofZ, rise: 15, overhang: 0.22, color: roofColor, ridge: lv >= 4 ? 'jade' : 'none', sag: 2.5, lanterns: lv >= 4 ? 1 : 0 });
  roofZ += 12;
  if (lv >= 5) {
    box(ctx, 0.05, -0.05, 0.72, 0.6, roofZ, 13, walls);
    roof(ctx, { w: 0.82, h: 0.7, z: roofZ + 13, rise: 11, overhang: 0.16, color: roofColor, ridge: 'gold', lanterns: 1, sag: 2 });
  } else if (lv >= 3) {
    box(ctx, -0.52, -0.35, 0.36, 0.42, 0, 13, wallColors(PALETTE.wood));
    roof(ctx, { cx: -0.52, cy: -0.35, w: 0.42, h: 0.48, z: 13, rise: 8, overhang: 0.1, color: roofColor, sag: 1.5 });
  }
  if (lv >= 3) {
    lantern(ctx, iso(0.55, 0.55).x, iso(0.55, 0.55).y - 12, 0.8);
    treeAt(ctx, iso(-0.55, 0.6), 0.55);
  }
  if (lv >= 4) banner(ctx, iso(0.62, -0.55).x, iso(0.62, -0.55).y, 30, PALETTE.red);
}

function paintPaddy(ctx: Ctx, lv: number): void {
  const terraces = lv >= 5 ? 3 : lv >= 3 ? 2 : 1;
  plot(ctx, 2, 2, '#7d6b45', '#5f5236');
  for (let t = 0; t < terraces; t++) {
    const z = t * 5;
    const shrink = 1 - t * 0.12;
    const offset = 0.1 - t * 0.06;
    const w = 1.7 * shrink;
    const h = 1.7 * shrink;
    poly(ctx, diamondPts(w, h, z, 0, offset), t % 2 ? '#4d9a8d' : '#5aa89a', rgba('#2f5f4c', 0.4));
    // Water strips and rice rows follow the iso grid.
    for (let r = -2; r <= 2; r++) {
      const rowY = offset + r * 0.28;
      const a = iso(-w / 2 + 0.08, rowY, z + 0.5);
      const b = iso(w / 2 - 0.08, rowY, z + 0.5);
      ctx.strokeStyle = rgba('#a9e6cf', 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.strokeStyle = '#69b84a';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const t2 = (i + 0.4) / 5;
        const px = a.x + (b.x - a.x) * t2;
        const py = a.y + (b.y - a.y) * t2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + 1.4, py - 4);
        ctx.stroke();
      }
    }
    // Mud bunds.
    poly(ctx, diamondPts(w + 0.06, h + 0.06, z, 0, offset), 'rgba(0,0,0,0)', rgba('#6b5637', 0.6), 1.4);
  }
  if (lv >= 2) {
    box(ctx, -0.65, -0.55, 0.42, 0.36, 0, 11, wallColors(PALETTE.woodLight));
    roof(ctx, { cx: -0.65, cy: -0.55, w: 0.46, h: 0.4, z: 11, rise: 8, overhang: 0.1, color: PALETTE.thatch, sag: 1.5 });
  }
  if (lv >= 4) {
    // Water wheel.
    const p = iso(0.62, 0.6, 6);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * 10, p.y + Math.sin(a) * 10);
      ctx.strokeStyle = PALETTE.wood;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
  if (lv >= 3) {
    lantern(ctx, iso(-0.7, 0.7).x, iso(-0.7, 0.7).y - 10, 0.7);
  }
}

function paintLumber(ctx: Ctx, lv: number): void {
  plot(ctx, 2, 2, '#8b7551', '#6b583b');
  const walls = wallColors(PALETTE.wood);
  box(ctx, -0.25, -0.2, 1.2, 0.95, 0, 16, walls);
  // Open front: draw roof on posts, no front wall.
  for (const gx of [-0.8, 0.35]) box(ctx, gx, 0.26, 0.09, 0.09, 0, 21, wallColors(PALETTE.woodDark));
  roof(ctx, { cx: -0.25, cy: -0.2, w: 1.35, h: 1.1, z: 16, rise: 13, overhang: 0.26, color: lv >= 4 ? PALETTE.tileGreen : PALETTE.thatch, ridge: lv >= 4 ? 'jade' : 'none', sag: 2 });
  // Log pile.
  for (let i = 0; i < Math.min(6, 2 + lv); i++) {
    const row = Math.floor(i / 3);
    const x = 0.25 + (i % 3) * 0.22;
    const y = 0.62 + row * 0.1;
    const p = iso(x, y, 5 + row * 4);
    ctx.fillStyle = '#a9743f';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 9, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78502a';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 3.6, 1.7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (lv >= 3) {
    const p = iso(-1.2, 0.4, 0);
    treePine(ctx, p.x, p.y, 0.8);
    const q = iso(-0.95, 1.2, 6);
    ctx.fillStyle = '#8f6a3d';
    ctx.fillRect(q.x - 3, q.y - 12, 6, 12);
  }
  if (lv >= 4) {
    // Sawhorse and planks.
    const p = iso(0.95, -0.9, 0);
    box(ctx, 0.95, -0.9, 0.7, 0.3, 0, 6, wallColors('#b8834f'));
    const q = iso(0.95, -0.9, 10);
    ctx.strokeStyle = PALETTE.stoneLight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(q.x - 12, q.y);
    ctx.lineTo(q.x + 12, q.y - 8);
    ctx.stroke();
  }
  if (lv >= 5) {
    lantern(ctx, iso(0.85, 0.75).x, iso(0.85, 0.75).y - 12, 0.8);
  }
}

function paintQuarry(ctx: Ctx, lv: number): void {
  plot(ctx, 2, 2, '#9c8f74', '#726755');
  const pit = iso(0, 0.1, 0);
  ctx.fillStyle = '#5d5445';
  ctx.beginPath();
  ctx.ellipse(pit.x, pit.y, 34, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#776b55';
  ctx.beginPath();
  ctx.ellipse(pit.x, pit.y - 3, 26, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stone terraces.
  for (let i = 0; i < Math.min(4, 2 + Math.floor(lv / 2)); i++) {
    const p = iso(-0.6 + i * 0.15, 0.5 - i * 0.12, 3 + i * 4);
    ctx.fillStyle = i % 2 ? '#bcb4a2' : '#a8a08e';
    ctx.beginPath();
    ctx.moveTo(p.x - 18, p.y);
    ctx.lineTo(p.x - 10, p.y - 8);
    ctx.lineTo(p.x + 8, p.y - 6);
    ctx.lineTo(p.x + 16, p.y + 2);
    ctx.closePath();
    ctx.fill();
  }
  // Cut blocks.
  for (let i = 0; i < 2 + lv; i++) {
    const bx = 0.35 + (i % 3) * 0.28;
    const by = 0.55 + Math.floor(i / 3) * 0.2;
    box(ctx, bx, by, 0.22, 0.22, 2, 8, {
      left: PALETTE.stoneLight,
      right: PALETTE.stoneDark,
      top: PALETTE.stoneLight,
    });
  }
  // Crane.
  const base = iso(0.75, -0.7, 0);
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(base.x, base.y - 42);
  ctx.lineTo(base.x - 26, base.y - 34);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#54402a';
  ctx.beginPath();
  ctx.moveTo(base.x - 26, base.y - 34);
  ctx.lineTo(base.x - 26, base.y - 16);
  ctx.stroke();
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.fillRect(base.x - 31, base.y - 18, 10, 8);
  if (lv >= 4) {
    box(ctx, -0.55, -0.55, 0.5, 0.4, 0, 12, wallColors(PALETTE.woodLight));
    roof(ctx, { cx: -0.55, cy: -0.55, w: 0.56, h: 0.46, z: 12, rise: 8, overhang: 0.12, color: PALETTE.thatch, sag: 1.5 });
  }
}

function paintWarehouse(ctx: Ctx, lv: number): void {
  const walls = wallColors(lv >= 3 ? '#d8c49f' : PALETTE.wood);
  plot(ctx, 2, 2, '#b4a583', '#8c7f62');
  box(ctx, 0, -0.1, 1.55, 1.35, lv >= 3 ? 6 : 0, lv >= 5 ? 30 : 22, walls);
  if (lv >= 3) {
    box(ctx, 0, -0.1, 1.5, 1.3, 0, 6, { left: PALETTE.stone, right: PALETTE.stoneDark, top: PALETTE.stoneLight });
  }
  door(ctx, 0, -0.1, 1.55, 1.35, lv >= 3 ? 6 : 0, 0, 0.42, 16);
  door(ctx, 0, -0.1, 1.55, 1.35, lv >= 3 ? 6 : 0, 0.52, 0.3, 12);
  roof(ctx, {
    w: lv >= 5 ? 1.35 : 1.65,
    h: lv >= 5 ? 1.25 : 1.45,
    z: (lv >= 3 ? 6 : 0) + (lv >= 5 ? 30 : 22),
    rise: 17,
    overhang: 0.22,
    color: lv >= 4 ? PALETTE.tileGreen : '#4f7f6a',
    ridge: lv >= 4 ? 'jade' : 'none',
    sag: 2.4,
    lanterns: lv >= 4 ? 1 : 0,
  });
  if (lv >= 5) {
    roof(ctx, { w: 1.7, h: 1.5, z: 6 + 22, rise: 9, overhang: 0.3, color: PALETTE.tileGreen, sag: 2.4, ridge: 'jade' });
  }
  // Crates and barrels.
  for (let i = 0; i < Math.min(4, lv); i++) {
    const p = iso(-0.85 + i * 0.28, 0.95, 3);
    ctx.fillStyle = '#b8834f';
    ctx.fillRect(p.x - 5, p.y - 10, 10, 10);
    ctx.strokeStyle = '#7c552c';
    ctx.lineWidth = 1;
    ctx.strokeRect(p.x - 5, p.y - 10, 10, 10);
    ctx.beginPath();
    ctx.moveTo(p.x - 5, p.y - 5);
    ctx.lineTo(p.x + 5, p.y - 5);
    ctx.stroke();
  }
  if (lv >= 3) {
    const p = iso(0.72, 0.92, 3);
    ctx.fillStyle = '#a9743f';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 4, 6, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintMarket(ctx: Ctx, lv: number): void {
  plot(ctx, 3, 2, '#cbb894', '#a08c6b');
  const stalls = Math.min(4, 2 + Math.floor(lv / 2));
  for (let i = 0; i < stalls; i++) {
    const cx = -0.9 + (i % 2) * 1.05;
    const cy = -0.35 + Math.floor(i / 2) * 0.85;
    box(ctx, cx - 0.3, cy + 0.15, 0.09, 0.09, 0, 20, wallColors(PALETTE.woodDark));
    box(ctx, cx + 0.3, cy + 0.15, 0.09, 0.09, 0, 20, wallColors(PALETTE.woodDark));
    // Counter with goods.
    box(ctx, cx, cy + 0.16, 0.62, 0.26, 0, 9, wallColors(PALETTE.woodLight));
    for (let g = 0; g < 3; g++) {
      const p = iso(cx - 0.18 + g * 0.18, cy + 0.16, 12);
      ctx.fillStyle = ['#FFC83D', '#73C947', '#E53935'][(g + i) % 3];
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Striped awning.
    const p = iso(cx, cy, 20);
    ctx.fillStyle = i % 2 ? '#E53935' : '#30CFE3';
    ctx.beginPath();
    ctx.moveTo(p.x - 22, p.y - 2);
    ctx.lineTo(p.x + 14, p.y - 12);
    ctx.lineTo(p.x + 24, p.y - 4);
    ctx.lineTo(p.x - 12, p.y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba('#FFF4DC', 0.85);
    ctx.beginPath();
    ctx.moveTo(p.x - 17, p.y - 4.2);
    ctx.lineTo(p.x + 1, p.y - 11);
    ctx.lineTo(p.x + 4, p.y - 9);
    ctx.lineTo(p.x - 14, p.y - 2);
    ctx.closePath();
    ctx.fill();
    lantern(ctx, p.x + 20, p.y + 2, 0.65);
  }
  // Banners and crates.
  banner(ctx, iso(-1.25, -0.75).x, iso(-1.25, -0.75).y, 44, PALETTE.jade);
  if (lv >= 3) {
    const p = iso(0.9, -0.75, 0);
    box(ctx, 0.9, -0.75, 0.4, 0.35, 0, 12, wallColors(PALETTE.wood));
    roof(ctx, { cx: 0.9, cy: -0.75, w: 0.46, h: 0.4, z: 12, rise: 7, overhang: 0.1, color: PALETTE.tileGreen, sag: 1.5 });
    const q = iso(0.55, 0.55, 0);
    ctx.fillStyle = '#b8834f';
    ctx.fillRect(q.x - 5, q.y - 9, 10, 9);
    ctx.strokeStyle = '#7c552c';
    ctx.strokeRect(q.x - 5, q.y - 9, 10, 9);
  }
  if (lv >= 5) {
    // Grand entrance gate.
    const g = iso(-0.9, -0.95, 0);
    ctx.fillStyle = '#a82724';
    ctx.fillRect(g.x - 16, g.y - 30, 4, 30);
    ctx.fillRect(g.x + 12, g.y - 30, 4, 30);
    ctx.fillStyle = '#E53935';
    ctx.fillRect(g.x - 20, g.y - 34, 40, 6);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(g.x - 20, g.y - 28, 40, 2);
  }
}

function paintTemple(ctx: Ctx, lv: number): void {
  const tiers = lv >= 5 ? 3 : lv >= 3 ? 2 : 1;
  const roofColor = lv >= 7 ? PALETTE.tileBlue : PALETTE.tileGreen;
  plot(ctx, 3, 3, '#cfc4a8', '#a89a7b');
  box(ctx, 0, 0, 2.2, 2.2, 0, 8, { left: PALETTE.stoneLight, right: PALETTE.stone, top: PALETTE.stoneLight });
  stoneSteps(ctx, 0, 1.15, 1.2, 0);
  let z = 8;
  let w = 1.6;
  let h = 1.5;
  for (let t = 0; t < tiers; t++) {
    const height = t === 0 ? 26 : 18;
    box(ctx, 0, 0, w, h, z, height, wallColors(PALETTE.plaster));
    for (const gx of [-w / 2 + 0.12, -w / 6, w / 6, w / 2 - 0.12]) {
      box(ctx, gx, h / 2, 0.09, 0.09, z, height, wallColors('#b5432f'));
    }
    door(ctx, 0, 0, w, h, z, 0, 0.3, 14);
    windowRight(ctx, 0, 0, w, h, z + 8, -0.3, 0.2, 6);
    windowLeft(ctx, 0, 0, w, h, z + 8, 0.3, 0.2, 6);
    roof(ctx, {
      w: w + 0.1,
      h: h + 0.1,
      z: z + height,
      rise: t === tiers - 1 ? 22 : 12,
      overhang: 0.42 - t * 0.05,
      color: roofColor,
      ridge: lv >= 3 ? 'gold' : 'none',
      lanterns: lv >= 2 ? 2 : 0,
      sag: 3.5,
      finial: t === tiers - 1,
    });
    z += height + (t === tiers - 1 ? 0 : 9);
    w *= 0.78;
    h *= 0.78;
  }
  // Stone lanterns and incense.
  for (const side of [-1, 1]) {
    const p = iso(side * 1.05, 1.1, 0);
    ctx.fillStyle = PALETTE.stoneDark;
    ctx.fillRect(p.x - 2.5, p.y - 14, 5, 14);
    ctx.fillStyle = PALETTE.stoneLight;
    ctx.fillRect(p.x - 5, p.y - 20, 10, 6);
    ctx.fillStyle = PALETTE.stone;
    ctx.fillRect(p.x - 6, p.y - 22, 12, 2);
    lantern(ctx, p.x, p.y - 17, 0.5);
  }
  const incense = iso(0, 1.05, 6);
  ctx.fillStyle = '#6b5a3f';
  ctx.beginPath();
  ctx.ellipse(incense.x, incense.y, 7, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba('#FFF4DC', 0.5);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(incense.x, incense.y - 2);
  ctx.quadraticCurveTo(incense.x + 6, incense.y - 16, incense.x - 3, incense.y - 28);
  ctx.stroke();
  if (lv >= 2) treeAt(ctx, iso(-1.15, -0.95), 0.7);
  if (lv >= 4) treeAt(ctx, iso(1.12, -0.9), 0.65);
}

function paintLantern(ctx: Ctx, lv: number): void {
  plot(ctx, 1, 1, '#a9a08c', '#847b67');
  const p = iso(0, 0, 0);
  ctx.fillStyle = PALETTE.stone;
  ctx.fillRect(p.x - 3, p.y - 26, 6, 26);
  ctx.fillStyle = PALETTE.stoneLight;
  ctx.fillRect(p.x - 8, p.y - 30, 16, 4);
  lantern(ctx, p.x, p.y - 34, 1.1);
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.fillRect(p.x - 9, p.y - 40, 18, 3);
  if (lv > 1) treeSakura(ctx, p.x + 16, p.y + 4, 0.5);
}

function paintSakura(ctx: Ctx): void {
  plot(ctx, 1, 1, '#84bf55', '#6aa445');
  const p = iso(0, 0.15, 0);
  treeSakura(ctx, p.x, p.y, 1.15);
  ctx.fillStyle = rgba('#FFB3CD', 0.55);
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(p.x + (i - 2) * 9, p.y + 3, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintPond(ctx: Ctx): void {
  const p = iso(0, 0, 0);
  ctx.fillStyle = '#6fa54c';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 2, 52, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(p.x - 10, p.y - 6, 4, p.x, p.y, 46);
  g.addColorStop(0, '#7fe3ec');
  g.addColorStop(0.6, '#30CFE3');
  g.addColorStop(1, '#1f8ba3');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 42, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Lily pads and koi.
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const x = p.x + Math.cos(a) * 22;
    const y = p.y + Math.sin(a) * 10;
    ctx.fillStyle = '#5aa83f';
    ctx.beginPath();
    ctx.ellipse(x, y, 6, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FF92BA';
    ctx.beginPath();
    ctx.arc(x + 2, y - 1, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff7a3d';
  ctx.beginPath();
  ctx.ellipse(p.x + 8, p.y - 4, 4.5, 2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Rocks and bridge.
  rockProp(ctx, p.x - 34, p.y + 4, 0.8);
  rockProp(ctx, p.x + 30, p.y + 10, 0.6);
  ctx.fillStyle = '#a9743f';
  ctx.fillRect(p.x - 14, p.y - 14, 28, 4);
  ctx.fillStyle = '#7c552c';
  for (let i = 0; i < 4; i++) ctx.fillRect(p.x - 14 + i * 7, p.y - 10, 2, 8);
  ctx.strokeStyle = '#7c552c';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(p.x - 14, p.y - 10);
  ctx.lineTo(p.x + 14, p.y - 10);
  ctx.stroke();
}

type Painter = (ctx: Ctx, level: number) => void;

const PAINTERS: Record<BuildingTypeId, Painter> = {
  palace: (ctx, lv) => paintPalace(ctx, lv),
  house: (ctx, lv) => paintHouse(ctx, lv),
  paddy: (ctx, lv) => paintPaddy(ctx, lv),
  lumber: (ctx, lv) => paintLumber(ctx, lv),
  quarry: (ctx, lv) => paintQuarry(ctx, lv),
  warehouse: (ctx, lv) => paintWarehouse(ctx, lv),
  market: (ctx, lv) => paintMarket(ctx, lv),
  temple: (ctx, lv) => paintTemple(ctx, lv),
  lantern: (ctx, lv) => paintLantern(ctx, lv),
  sakura: (ctx) => paintSakura(ctx),
  pond: (ctx) => paintPond(ctx),
};

const buildingCache = new Map<string, PaintedSprite>();

export function paintBuilding(type: BuildingTypeId, level: number): PaintedSprite {
  const lv = Math.max(1, Math.min(10, Math.round(level)));
  const key = `${type}:${lv}`;
  const cached = buildingCache.get(key);
  if (cached) return cached;

  const def = BUILDINGS[type];
  const w = def.size.w;
  const h = def.size.h;
  const pad = 16;
  const logicalW = (w + h) * HW + pad * 2;
  const logicalH = (w + h) * HH + MAX_HEIGHT + pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(logicalW * ART_SCALE);
  canvas.height = Math.ceil(logicalH * ART_SCALE);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d context unavailable');
  ctx.scale(ART_SCALE, ART_SCALE);
  const originX = logicalW / 2;
  const originY = pad + MAX_HEIGHT;
  ctx.translate(originX, originY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  shadow(ctx, w, h);
  PAINTERS[type](ctx, lv);

  const sprite: PaintedSprite = {
    canvas,
    originX: originX / logicalW,
    originY: originY / logicalH,
  };
  buildingCache.set(key, sprite);
  return sprite;
}

export function clearArtCache(): void {
  buildingCache.clear();
}

/* ---------------------------------------------------------------- */
/* Scaffolding, agents and props                                     */
/* ---------------------------------------------------------------- */

export function paintScaffold(w: number, h: number): PaintedSprite {
  const pad = 16;
  const logicalW = (w + h) * HW + pad * 2;
  const logicalH = (w + h) * HH + MAX_HEIGHT + pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(logicalW * ART_SCALE);
  canvas.height = Math.ceil(logicalH * ART_SCALE);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(ART_SCALE, ART_SCALE);
  const originX = logicalW / 2;
  const originY = pad + MAX_HEIGHT;
  ctx.translate(originX, originY);
  ctx.lineCap = 'round';

  const corners = [
    iso(-w / 2 + 0.1, -h / 2 + 0.1),
    iso(w / 2 - 0.1, -h / 2 + 0.1),
    iso(w / 2 - 0.1, h / 2 - 0.1),
    iso(-w / 2 + 0.1, h / 2 - 0.1),
  ];
  const top = 58;
  ctx.strokeStyle = '#8b6236';
  ctx.lineWidth = 2;
  corners.forEach((c) => {
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x, c.y - top);
    ctx.stroke();
  });
  for (let level = 1; level <= 3; level++) {
    const y = -top * (level / 3);
    ctx.strokeStyle = '#c08a4e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    corners.forEach((c, i) => {
      if (i === 0) ctx.moveTo(c.x, c.y + y);
      else ctx.lineTo(c.x, c.y + y);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,244,220,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y + y + 3);
    ctx.lineTo(corners[2].x, corners[2].y + y + 3);
    ctx.stroke();
  }
  ctx.strokeStyle = '#a9743f';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(corners[1].x, corners[1].y);
  ctx.lineTo(corners[1].x, corners[1].y - top + 6);
  ctx.moveTo(corners[1].x, corners[1].y - 26);
  ctx.lineTo(corners[1].x - 24, corners[1].y - 10);
  ctx.stroke();

  const sprite: PaintedSprite = { canvas, originX: originX / logicalW, originY: originY / logicalH };
  return sprite;
}

export function paintCitizen(role: 'farmer' | 'artisan' | 'merchant' | 'scholar' | 'noble' | 'soldier'): HTMLCanvasElement {
  const colors: Record<string, [string, string]> = {
    farmer: ['#5b8f3c', '#8fd45f'],
    artisan: ['#C98B4B', '#f0b877'],
    merchant: ['#2b8fae', '#30CFE3'],
    scholar: ['#6b45a8', '#8955D9'],
    noble: ['#c2557c', '#FF92BA'],
    soldier: ['#a82724', '#E53935'],
  };
  const [robe, hat] = colors[role];
  const canvas = document.createElement('canvas');
  const s = 2;
  canvas.width = 20 * s;
  canvas.height = 30 * s;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(s, s);
  // shadow
  ctx.fillStyle = 'rgba(16,30,50,0.25)';
  ctx.beginPath();
  ctx.ellipse(10, 27, 5.5, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // robe
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(7, 13);
  ctx.lineTo(13, 13);
  ctx.lineTo(14.5, 26);
  ctx.lineTo(5.5, 26);
  ctx.closePath();
  ctx.fill();
  // arms
  ctx.strokeStyle = robe;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(7, 16);
  ctx.lineTo(4.6, 21);
  ctx.moveTo(13, 16);
  ctx.lineTo(15.4, 21);
  ctx.stroke();
  // head
  ctx.fillStyle = '#f0c9a0';
  ctx.beginPath();
  ctx.arc(10, 9.6, 3.1, 0, Math.PI * 2);
  ctx.fill();
  // hat
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(10, 7.2, 5.4, 1.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, 6.4, 2.1, Math.PI, 0);
  ctx.fill();
  // sash
  ctx.fillStyle = 'rgba(255,244,220,0.65)';
  ctx.fillRect(7, 18, 6, 1.4);
  return canvas;
}

export function paintPetal(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 10;
  canvas.height = 10;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(5, 5, 1, 5, 5, 5);
  g.addColorStop(0, '#ffd7e5');
  g.addColorStop(1, '#ff9dbd');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(5, 5, 4.4, 2.4, 0.5, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

export function paintSmoke(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
  g.addColorStop(0, 'rgba(240,240,235,0.55)');
  g.addColorStop(1, 'rgba(240,240,235,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(16, 16, 16, 0, Math.PI * 2);
  ctx.fill();
  return canvas;
}

export function paintGlow(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,200,90,0.85)');
  g.addColorStop(0.35, 'rgba(255,170,70,0.35)');
  g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

export function paintTreeSprite(kind: 'sakura' | 'pine' | 'bamboo'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 72;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(36, 80);
  if (kind === 'sakura') treeSakura(ctx, 0, 0, 1.15);
  else if (kind === 'pine') treePine(ctx, 0, 0, 1.3);
  else treeBamboo(ctx, 0, 0, 1.3);
  return canvas;
}

export function paintRockSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(32, 40);
  rockProp(ctx, 0, 0, 1.4);
  return canvas;
}

export function paintBoat(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 72;
  canvas.height = 52;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(36, 32);
  // hull
  ctx.fillStyle = '#8b5a33';
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.quadraticCurveTo(0, 9, 20, 0);
  ctx.lineTo(14, -5);
  ctx.lineTo(-14, -5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8834f';
  ctx.fillRect(-14, -8, 28, 3);
  // canopy
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.lineTo(-4, -20);
  ctx.lineTo(8, -20);
  ctx.lineTo(8, -8);
  ctx.stroke();
  ctx.fillStyle = '#E53935';
  ctx.beginPath();
  ctx.moveTo(-8, -20);
  ctx.lineTo(11, -20);
  ctx.lineTo(6, -24);
  ctx.lineTo(-4, -24);
  ctx.closePath();
  ctx.fill();
  lantern(ctx, 12, -12, 0.55);
  return canvas;
}
