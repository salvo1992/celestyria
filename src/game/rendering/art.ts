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
    ctx.strokeStyle = rgba('#08150f', 0.30);
    ctx.lineWidth = 0.9;
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      const ex = start.x + (end.x - start.x) * t;
      const ey = start.y + (end.y - start.y) * t + sag * 0.6 * Math.sin(Math.PI * t);
      const rx = ridgeNear.x + (ridgeFar.x - ridgeNear.x) * t;
      const ry = ridgeNear.y + (ridgeFar.y - ridgeNear.y) * t;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    // Horizontal tile courses, so the roof reads as stacked tiles.
    ctx.strokeStyle = rgba('#08150f', 0.22);
    ctx.lineWidth = 0.7;
    for (let row = 1; row < 4; row += 1) {
      const f = row / 4;
      ctx.beginPath();
      for (let i = 0; i <= 9; i += 1) {
        const t = i / 9;
        const ex = start.x + (end.x - start.x) * t;
        const ey = start.y + (end.y - start.y) * t + sag * 0.6 * Math.sin(Math.PI * t);
        const rx = ridgeNear.x + (ridgeFar.x - ridgeNear.x) * t;
        const ry = ridgeNear.y + (ridgeFar.y - ridgeNear.y) * t;
        const px = ex + (rx - ex) * f;
        const py = ey + (ry - ey) * f;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  };

  drawFace(B, C, R2, R2, light);
  // Front-left trapezoid: C -> D along the eave, then up to the ridge end at D
  // (R1) and across to R2. Reversing those two ridge points folds the quad and
  // leaves a wall-coloured triangular gap in the roof.
  drawFace(C, D, R1, R2, mid);

  // Eave lip and the dark wooden fascia under it.
  ctx.beginPath();
  ctx.moveTo(B.x, B.y);
  edge(B, C, sag);
  ctx.strokeStyle = rgba('#2b1a0e', 0.65);
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(C.x, C.y);
  edge(C, D, sag);
  ctx.strokeStyle = rgba('#2b1a0e', 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Upturned eave corners: the signature of eastern roofs.
  const midRidge = { x: (R1.x + R2.x) / 2, y: (R1.y + R2.y) / 2 };
  const tip = (corner: P) => {
    const dx = corner.x - midRidge.x;
    const dy = corner.y - midRidge.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    const tx = corner.x + (dx / len) * 6;
    const ty = corner.y + (dy / len) * 6 - 5;
    ctx.beginPath();
    ctx.moveTo(corner.x - 4, corner.y + 1);
    ctx.quadraticCurveTo(corner.x + (dx / len) * 4, corner.y + (dy / len) * 3 - 3, tx, ty);
    ctx.lineTo(corner.x + 3, corner.y + 1.5);
    ctx.closePath();
    ctx.fillStyle = mix(o.color, '#000000', 0.4);
    ctx.fill();
    ctx.strokeStyle = rgba('#2b1a0e', 0.42);
    ctx.lineWidth = 0.8;
    ctx.stroke();
  };
  tip(B);
  tip(C);
  tip(D);

  // Ridge caps and ornate ends.
  if (rl > 0.2) {
    ctx.beginPath();
    ctx.moveTo(R1.x, R1.y);
    ctx.lineTo(R2.x, R2.y);
    ctx.strokeStyle = o.ridge === 'gold' ? PALETTE.gold : o.ridge === 'jade' ? PALETTE.jade : rgba('#1b1208', 0.4);
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.strokeStyle = rgba('#fff4dc', 0.35);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(R1.x, R1.y - 1.4);
    ctx.lineTo(R2.x, R2.y - 1.4);
    ctx.stroke();
    for (const r of [R1, R2]) {
      ctx.fillStyle = o.ridge === 'gold' ? PALETTE.gold : mix(o.color, '#000000', 0.35);
      ctx.beginPath();
      ctx.arc(r.x, r.y - 1, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(r.x, r.y - 2);
      ctx.quadraticCurveTo(r.x + (r === R1 ? -6 : 6), r.y - 8, r.x + (r === R1 ? -9 : 9), r.y - 6);
      ctx.strokeStyle = o.ridge === 'gold' ? PALETTE.gold : rgba('#2b1a0e', 0.6);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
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

/* ---------------------------------------------------------------- */
/* Vegetation: layered, silhouetted and varied                      */
/* ---------------------------------------------------------------- */

function groundShadow(ctx: Ctx, x: number, y: number, rx: number, ry: number): void {
  const g = ctx.createRadialGradient(x, y, 1, x, y, rx);
  g.addColorStop(0, 'rgba(20,40,28,0.30)');
  g.addColorStop(0.65, 'rgba(20,40,28,0.14)');
  g.addColorStop(1, 'rgba(20,40,28,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function blossomClump(ctx: Ctx, x: number, y: number, r: number, tone: number): void {
  const dark = tone % 2 ? '#d9698f' : '#e2739c';
  const mid = tone % 2 ? '#ff9fbe' : '#ffb3cd';
  const light = '#ffd6e4';
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(x, y + r * 0.18, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mid;
  ctx.beginPath();
  ctx.arc(x - r * 0.22, y - r * 0.18, r * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(x - r * 0.34, y - r * 0.36, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  // Petal dabs give the clump a leafy, blossom-like edge instead of a circle.
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2 + r;
    const rr = r * (0.72 + (i % 3) * 0.1);
    ctx.fillStyle = i % 3 === 0 ? light : i % 3 === 1 ? mid : light;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85, r * 0.2, r * 0.14, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(150,50,80,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.5, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function treeSakura(ctx: Ctx, x: number, y: number, scale = 1, variant = 0): void {
  const v = ((variant % 5) + 5) % 5;
  const tall = 1 + v * 0.06;
  const spread = [1, 1.18, 0.92, 1.1, 0.8][v];
  const trunkH = 22 * tall;
  groundShadow(ctx, x + 2 * scale, y + 1, 13 * spread * scale, 4.6 * scale);
  // Trunk and two branches.
  ctx.strokeStyle = '#5f4229';
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  if (v === 3) {
    ctx.quadraticCurveTo(x - 6 * scale, y - trunkH * 0.5, x - 3 * scale, y - trunkH);
  } else {
    ctx.quadraticCurveTo(x + 2 * scale, y - trunkH * 0.5, x, y - trunkH);
  }
  ctx.stroke();
  ctx.strokeStyle = '#775434';
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y - trunkH * 0.55);
  ctx.lineTo(x - 7 * spread * scale, y - trunkH * 0.95);
  ctx.moveTo(x, y - trunkH * 0.62);
  ctx.lineTo(x + 7 * spread * scale, y - trunkH * 1.05);
  ctx.stroke();

  const clumps: [number, number, number, number][] =
    v === 0
      ? [[0, -34, 12, 0], [-11, -28, 9, 1], [11, -29, 9, 1], [-5, -42, 8, 0], [7, -41, 7, 1], [0, -24, 9, 1]]
      : v === 1
        ? [[0, -32, 14, 0], [-15, -27, 10, 1], [15, -27, 10, 1], [-7, -41, 9, 1], [8, -40, 9, 0], [0, -22, 10, 1], [-20, -20, 6, 0], [20, -21, 6, 0]]
        : v === 2
          ? [[0, -38, 10, 0], [-9, -31, 8, 1], [9, -32, 8, 0], [0, -47, 7, 1], [-12, -22, 6, 1], [11, -21, 6, 0]]
          : v === 3
            ? [[-4, -33, 12, 1], [-15, -26, 8, 0], [7, -30, 10, 0], [-8, -42, 8, 1], [12, -39, 7, 1], [-2, -22, 8, 0]]
            : [[0, -28, 10, 0], [-8, -24, 7, 1], [8, -24, 7, 1], [0, -35, 7, 0], [-4, -20, 6, 1]];
  clumps.forEach(([bx, by, r, tone]) => {
    blossomClump(ctx, x + bx * spread * scale, y + by * tall * scale, r * scale, tone + (v % 2));
  });
  // Loose petals on the air and on the ground.
  ctx.fillStyle = 'rgba(255,190,212,0.85)';
  for (let i = 0; i < 7; i++) {
    const px = x + Math.sin(i * 2.3 + v) * 16 * scale;
    const py = y - 20 * scale + Math.cos(i * 1.7 + v) * 20 * scale;
    ctx.beginPath();
    ctx.ellipse(px, py, 1.5 * scale, 0.9 * scale, i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,170,198,0.55)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.ellipse(x - 12 * scale + i * 4.5 * scale, y - 1 + (i % 2), 2.2 * scale, 1 * scale, 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function treeAt(ctx: Ctx, p: P, scale = 1): void {
  treeSakura(ctx, p.x, p.y, scale, 0);
}

function treePine(ctx: Ctx, x: number, y: number, scale = 1, variant = 0): void {
  const v = ((variant % 4) + 4) % 4;
  const h = [24, 30, 20, 27][v];
  groundShadow(ctx, x + 2 * scale, y + 1, 12 * scale, 4 * scale);
  ctx.strokeStyle = '#5a3a24';
  ctx.lineWidth = 2.6 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - 3 * scale, y - h * 0.5 * scale, x + (v === 2 ? -3 : 1) * scale, y - h * scale);
  ctx.stroke();
  const pads = v === 3 ? 5 : 4;
  for (let i = 0; i < pads; i++) {
    const yy = y - (8 + i * (h / pads)) * scale;
    const rr = (13 - i * 2.1) * scale;
    const cx = x + (v === 3 ? (i % 2 ? 3 : -3) * scale : 0);
    ctx.fillStyle = i % 2 ? '#235f3a' : '#2c7445';
    ctx.beginPath();
    ctx.moveTo(cx - rr, yy + 3 * scale);
    ctx.quadraticCurveTo(cx, yy - 7 * scale, cx + rr, yy + 3 * scale);
    ctx.quadraticCurveTo(cx, yy + 8 * scale, cx - rr, yy + 3 * scale);
    ctx.fill();
    ctx.fillStyle = i % 2 ? '#3d8c54' : '#4a9d61';
    ctx.beginPath();
    ctx.moveTo(cx - rr * 0.72, yy + 1.6 * scale);
    ctx.quadraticCurveTo(cx - rr * 0.1, yy - 5 * scale, cx + rr * 0.7, yy + 1.4 * scale);
    ctx.quadraticCurveTo(cx + rr * 0.1, yy + 3.4 * scale, cx - rr * 0.72, yy + 1.6 * scale);
    ctx.fill();
    // Needle tufts along the pad edge.
    ctx.strokeStyle = i % 2 ? '#5aa96e' : '#6fbd80';
    ctx.lineWidth = 0.8 * scale;
    for (let n = -3; n <= 3; n += 1) {
      const nx = cx + n * rr * 0.22;
      ctx.beginPath();
      ctx.moveTo(nx, yy + 2 * scale);
      ctx.lineTo(nx + (n % 2 ? 2 : -2) * scale, yy + 5.4 * scale);
      ctx.stroke();
    }
  }
}

function treeBamboo(ctx: Ctx, x: number, y: number, scale = 1, variant = 0): void {
  const v = ((variant % 4) + 4) % 4;
  const culms = [4, 6, 3, 7][v];
  groundShadow(ctx, x + 1 * scale, y + 1, 10 * scale, 3.4 * scale);
  for (let i = 0; i < culms; i++) {
    const bx = x + (i - (culms - 1) / 2) * 4.2 * scale;
    const top = y - (24 + (i % 3) * 6 + v * 2) * scale;
    ctx.strokeStyle = i % 2 ? '#6fae46' : '#84c554';
    ctx.lineWidth = 1.7 * scale;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.quadraticCurveTo(bx + 2 * scale, y - 12 * scale, bx + (i % 2 ? -3 : 3) * scale, top);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(50,80,40,0.45)';
    ctx.lineWidth = 0.9 * scale;
    for (let n = 1; n < 4; n++) {
      const ny = y - ((y - top) * n) / 4;
      ctx.beginPath();
      ctx.moveTo(bx - 2 * scale, ny);
      ctx.lineTo(bx + 2 * scale, ny);
      ctx.stroke();
    }
    ctx.fillStyle = i % 2 ? '#8fd45f' : '#79c14e';
    for (let l = 0; l < 4; l++) {
      const ly = top + l * 5 * scale;
      const dir = l % 2 ? 1 : -1;
      ctx.beginPath();
      ctx.ellipse(bx + dir * 5 * scale, ly, 5.2 * scale, 1.7 * scale, dir * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function treeCommon(ctx: Ctx, x: number, y: number, scale = 1, variant = 0): void {
  const v = ((variant % 3) + 3) % 3;
  groundShadow(ctx, x + 2 * scale, y + 1, 12 * scale, 4.2 * scale);
  ctx.strokeStyle = '#6b472c';
  ctx.lineWidth = 2.6 * scale;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + (v - 1) * 2 * scale, y - 18 * scale);
  ctx.stroke();
  const greens = [['#3f7d3c', '#5aa246', '#78bf5c'], ['#356f36', '#4d9140', '#6cb254'], ['#477f3a', '#63a94a', '#84c562']][v];
  const blobs: [number, number, number][] = [
    [-7, -25, 10], [7, -25, 10], [0, -34, 11], [-11, -33, 7], [11, -32, 7], [0, -22, 9],
  ];
  blobs.forEach(([bx, by, r], i) => {
    ctx.fillStyle = greens[i % 3];
    ctx.beginPath();
    ctx.arc(x + bx * scale, y + by * scale, r * scale, 0, Math.PI * 2);
    ctx.fill();
    // Leaf dabs break the round silhouette.
    for (let d = 0; d < 7; d += 1) {
      const a = d * 1.7 + i;
      ctx.fillStyle = d % 2 ? greens[(i + 1) % 3] : greens[(i + 2) % 3];
      ctx.beginPath();
      ctx.ellipse(
        x + bx * scale + Math.cos(a) * r * 0.86 * scale,
        y + by * scale + Math.sin(a) * r * 0.7 * scale,
        r * 0.22 * scale,
        r * 0.16 * scale,
        a,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  });
  ctx.fillStyle = rgba('#d8ef9a', 0.35);
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.arc(x + Math.sin(i * 1.9 + v) * 9 * scale, y - 30 * scale + Math.cos(i) * 6 * scale, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bushProp(ctx: Ctx, x: number, y: number, scale = 1, variant = 0): void {
  const v = ((variant % 5) + 5) % 5;
  groundShadow(ctx, x + 1, y + 1, 9 * scale, 3 * scale);
  const greens = ['#3f7d3c', '#4e9142', '#5aa34a', '#367737', '#68ab52'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = greens[(i + v) % greens.length];
    ctx.beginPath();
    ctx.arc(x + (i - 1.5) * 4 * scale, y - 4 * scale - (i % 2) * 3 * scale, (6 - (i % 2)) * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  if (v % 2 === 0) {
    ctx.fillStyle = v === 0 ? '#ff9dbb' : v === 2 ? '#ffd76a' : '#c7a3ff';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(x + (i - 1.5) * 3.4 * scale, y - 6 * scale, 1.2 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function flowerPatch(ctx: Ctx, x: number, y: number, scale = 1, variant = 0): void {
  const colors = ['#ffd76a', '#ff9dbb', '#c7a3ff', '#fff4dc', '#ff7a6b', '#8fe3ff'];
  const color = colors[((variant % 6) + 6) % 6];
  ctx.strokeStyle = 'rgba(70,120,60,0.8)';
  ctx.lineWidth = 1 * scale;
  for (let i = 0; i < 6; i++) {
    const px = x + Math.sin(i * 2.1 + variant) * 7 * scale;
    const py = y - (i % 3) * 2 * scale;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + (i % 2 ? 1.5 : -1.5) * scale, py - 5 * scale);
    ctx.stroke();
  }
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const px = x + Math.sin(i * 2.1 + variant) * 7 * scale;
    const py = y - (i % 3) * 2 * scale - 5 * scale;
    ctx.beginPath();
    ctx.arc(px, py, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f7efcf';
  for (let i = 0; i < 6; i++) {
    const px = x + Math.sin(i * 2.1 + variant) * 7 * scale;
    const py = y - (i % 3) * 2 * scale - 5 * scale;
    ctx.beginPath();
    ctx.arc(px, py, 0.5 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function reedProp(ctx: Ctx, x: number, y: number, scale = 1): void {
  ctx.strokeStyle = 'rgba(70,120,70,0.9)';
  ctx.lineWidth = 1.2 * scale;
  for (let i = 0; i < 5; i++) {
    const bx = x + (i - 2) * 2.2 * scale;
    const top = y - (12 + (i % 3) * 4) * scale;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.quadraticCurveTo(bx + (i % 2 ? 2 : -2) * scale, y - 7 * scale, bx + (i % 2 ? 3 : -3) * scale, top);
    ctx.stroke();
    ctx.fillStyle = '#b08a4a';
    ctx.beginPath();
    ctx.ellipse(bx + (i % 2 ? 3 : -3) * scale, top, 1.4 * scale, 3 * scale, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function rockProp(ctx: Ctx, x: number, y: number, scale = 1, variant = 0): void {
  const v = ((variant % 5) + 5) % 5;
  const w = [10, 13, 8, 15, 9][v] * scale;
  const h = [11, 8, 14, 7, 10][v] * scale;
  groundShadow(ctx, x + 2, y + 1, w * 1.15, 3.4 * scale);
  poly(ctx, [
    { x: x - w, y: y + 1 },
    { x: x - w * 0.55, y: y - h },
    { x: x + w * 0.2, y: y - h * 1.05 },
    { x: x + w, y: y - h * 0.25 },
    { x: x + w * 0.6, y: y + 2 },
  ], '#8f8776', '#625c50');
  poly(ctx, [
    { x: x - w * 0.5, y: y - h * 0.15 },
    { x: x - w * 0.55, y: y - h },
    { x: x + w * 0.2, y: y - h * 1.05 },
    { x: x + w * 0.35, y: y - h * 0.35 },
  ], '#b8b09c');
  ctx.strokeStyle = 'rgba(80,110,70,0.55)';
  ctx.lineWidth = 1.2 * scale;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.6, y - 1);
  ctx.quadraticCurveTo(x, y - 4, x + w * 0.5, y - 1);
  ctx.stroke();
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

function fenceLine(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, z = 0, color = PALETTE.wood): void {
  ctx.strokeStyle = rgba('#3a2416', 0.5);
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 5; i += 1) {
    const t = i / 5;
    const p = iso(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z);
    ctx.fillStyle = color;
    ctx.fillRect(p.x - 0.9, p.y - 6, 1.8, 7);
  }
  for (const lift of [3, 6]) {
    const a = iso(x0, y0, z + lift);
    const b = iso(x1, y1, z + lift);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
}

function crateStack(ctx: Ctx, cx: number, cy: number, z = 0, count = 3): void {
  for (let i = 0; i < count; i += 1) {
    const gx = cx + (i % 2) * 0.24;
    const gy = cy + Math.floor(i / 2) * 0.2;
    box(ctx, gx, gy, 0.22, 0.22, z + Math.floor(i / 2) * 9, 9, wallColors('#b98a52'));
    const p = iso(gx, gy, z + Math.floor(i / 2) * 9 + 9);
    ctx.strokeStyle = rgba('#6b4a26', 0.55);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(p.x - 4, p.y + 3);
    ctx.lineTo(p.x + 4, p.y - 1);
    ctx.stroke();
  }
}

function barrelProp(ctx: Ctx, cx: number, cy: number, z = 0): void {
  const p = iso(cx, cy, z + 5);
  ctx.fillStyle = '#9a6a3c';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 4.2, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d3d20';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.strokeStyle = '#d9b977';
  ctx.beginPath();
  ctx.moveTo(p.x - 4, p.y - 2.5);
  ctx.lineTo(p.x + 4, p.y - 2.5);
  ctx.moveTo(p.x - 4, p.y + 2.5);
  ctx.lineTo(p.x + 4, p.y + 2.5);
  ctx.stroke();
}

function stoneLantern(ctx: Ctx, cx: number, cy: number, z = 0): void {
  const st = { left: PALETTE.stoneLight, right: PALETTE.stone, top: mix(PALETTE.stoneLight, '#fff', 0.1) };
  box(ctx, cx, cy, 0.24, 0.24, z, 3, st);
  box(ctx, cx, cy, 0.1, 0.1, z + 3, 7, st);
  const p = iso(cx, cy, z + 10);
  ctx.fillStyle = '#ffe6a8';
  ctx.fillRect(p.x - 3.4, p.y - 3, 6.8, 5.4);
  ctx.strokeStyle = '#6f6653';
  ctx.lineWidth = 1;
  ctx.strokeRect(p.x - 3.4, p.y - 3, 6.8, 5.4);
  ctx.fillStyle = '#5e5747';
  ctx.beginPath();
  ctx.moveTo(p.x - 5.4, p.y - 3.4);
  ctx.lineTo(p.x, p.y - 8);
  ctx.lineTo(p.x + 5.4, p.y - 3.4);
  ctx.closePath();
  ctx.fill();
}

function gardenBed(ctx: Ctx, cx: number, cy: number, w: number, h: number, flowers = true): void {
  poly(ctx, diamondPts(w, h, 0.6, cx, cy), '#5d8f45', rgba('#3f6b32', 0.5));
  for (let i = 0; i < 10; i += 1) {
    const p = iso(cx + (Math.sin(i * 2.3) * w) / 2.4, cy + (Math.cos(i * 1.7) * h) / 2.4, 1.2);
    if (flowers) {
      ctx.fillStyle = i % 3 === 0 ? '#ff9dbb' : i % 3 === 1 ? '#ffd76a' : '#fff4dc';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#4f8a3c';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 1, p.y - 4);
      ctx.stroke();
    }
  }
  // Small ornamental stones.
  for (const [sx, sy] of [[-0.28, 0.2], [0.3, -0.24]]) {
    const p = iso(cx + sx * w, cy + sy * h, 1);
    ctx.fillStyle = '#a9a294';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 3.4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function cartProp(ctx: Ctx, cx: number, cy: number, z = 0): void {
  const p = iso(cx, cy, z);
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(p.x - 9, p.y - 10, 18, 7);
  ctx.strokeStyle = '#5d3d20';
  ctx.lineWidth = 1;
  ctx.strokeRect(p.x - 9, p.y - 10, 18, 7);
  for (const wx of [-6, 6]) {
    ctx.fillStyle = '#4a3320';
    ctx.beginPath();
    ctx.arc(p.x + wx, p.y - 2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b98a52';
    ctx.beginPath();
    ctx.arc(p.x + wx, p.y - 2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#c9a06a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(p.x + 9, p.y - 8);
  ctx.lineTo(p.x + 15, p.y - 4);
  ctx.stroke();
}

/** Tiny standing figure used for fields and workshops. */
function personProp(ctx: Ctx, cx: number, cy: number, z: number, robe: string, hat: string): void {
  const p = iso(cx, cy, z);
  ctx.fillStyle = 'rgba(16,30,50,0.22)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, 3.4, 1.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = robe;
  ctx.beginPath();
  ctx.moveTo(p.x - 2.6, p.y - 1);
  ctx.lineTo(p.x - 1.4, p.y - 10);
  ctx.lineTo(p.x + 1.4, p.y - 10);
  ctx.lineTo(p.x + 2.6, p.y - 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f0c9a0';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 12, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 13.4, 3.4, 1.3, 0, 0, Math.PI * 2);
  ctx.fill();
}

function paintPalace(ctx: Ctx, lv: number): void {
  const roofColor = tierColor(lv);
  const roundRoof = lv >= 5 ? PALETTE.tileBlue : roofColor;
  const walls = wallColors(lv >= 3 ? mix(PALETTE.plaster, '#f7edd2', 0.45) : PALETTE.woodLight);
  const rich = lv >= 4;
  const stone = {
    left: mix(PALETTE.stone, '#ffffff', 0.1),
    right: mix(PALETTE.stone, '#000000', 0.12),
    top: PALETTE.stoneLight,
  };

  // Courtyard paving and a dark base line for depth.
  plot(ctx, 4, 4, lv >= 3 ? '#cfc2a2' : '#bcae8d', '#9c8d70');
  const baseShadow = iso(0, 0, 0);
  ctx.fillStyle = rgba('#2b2418', 0.16);
  ctx.beginPath();
  ctx.ellipse(baseShadow.x + 4, baseShadow.y + 8, 62, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Low front wall with a gate gap, and a gravel path.
  if (lv >= 2) {
    box(ctx, -1.25, 1.55, 1.1, 0.16, 0, 10, wallColors('#c8b394'));
    box(ctx, 1.25, 1.55, 1.1, 0.16, 0, 10, wallColors('#c8b394'));
    box(ctx, -1.85, 0.25, 0.16, 2.6, 0, 10, wallColors('#c8b394'));
    box(ctx, 1.85, 0.25, 0.16, 2.6, 0, 10, wallColors('#c8b394'));
    ctx.strokeStyle = '#b5a687';
    ctx.lineWidth = 6;
    const p1 = iso(0, 1.7, 0.4);
    const p2 = iso(0, 0.7, 0.4);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  } else {
    fenceLine(ctx, -1.5, 1.5, -0.45, 1.5, 0);
    fenceLine(ctx, 0.45, 1.5, 1.5, 1.5, 0);
    fenceLine(ctx, -1.5, 1.5, -1.5, 0.1, 0);
    fenceLine(ctx, 1.5, 1.5, 1.5, 0.1, 0);
  }

  // Stone platform rises with each tier.
  const platform = lv >= 3 ? 12 : lv >= 2 ? 8 : 3;
  box(ctx, 0, -0.15, 2.8 + (lv >= 4 ? 0.4 : 0), 2.1, 0, platform, stone);
  stoneSteps(ctx, 0, 1.05, 1.5 + (lv >= 4 ? 0.5 : 0), 0);

  const hallZ = platform;
  const hallH = lv === 1 ? 26 : 24;
  const hallW = lv === 1 ? 2.0 : 2.3;
  const hallD = lv === 1 ? 1.3 : 1.45;
  // Timber lower walls with a pale plaster band: readable at any zoom.
  const woodWalls = lv === 1 ? wallColors('#8a6238') : walls;
  box(ctx, 0, -0.1, hallW, hallD, hallZ, hallH, woodWalls);
  if (lv === 1) {
    const band = [
      iso(hallW / 2, -0.1 - hallD / 2, hallZ + hallH),
      iso(hallW / 2, -0.1 + hallD / 2, hallZ + hallH),
      iso(hallW / 2, -0.1 + hallD / 2, hallZ + hallH - 7),
      iso(hallW / 2, -0.1 - hallD / 2, hallZ + hallH - 7),
    ];
    poly(ctx, band, mix(PALETTE.plaster, '#e8d6b0', 0.2), rgba('#4a3320', 0.45));
  }
  door(ctx, 0, -0.1, hallW, hallD, hallZ, 0, lv >= 3 ? 0.5 : 0.4, lv === 1 ? 14 : 17);
  windowRight(ctx, 0, -0.1, hallW, hallD, hallZ + 5, -0.42, 0.32, 7);
  windowRight(ctx, 0, -0.1, hallW, hallD, hallZ + 5, 0.44, 0.32, 7);
  if (lv >= 2) windowLeft(ctx, 0, -0.1, hallW, hallD, hallZ + 5, -0.46, 0.3, 7);

  // Entrance columns in imperial red.
  if (lv >= 1) {
    for (const cxp of lv === 1 ? [-0.8, 0.8] : [-0.85, -0.28, 0.28, 0.85]) {
      box(ctx, cxp, 0.62, 0.1, 0.1, hallZ, hallH, wallColors('#b5432f'));
    }
    // Lattice frieze under the eaves.
    ctx.strokeStyle = rgba('#7a4a20', 0.55);
    ctx.lineWidth = 0.9;
    for (let i = -3; i <= 3; i += 1) {
      const a = iso(i * 0.28, 0.63, hallZ + hallH - 4);
      const b = iso(i * 0.28, 0.63, hallZ + hallH);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  if (lv >= 4) {
    const a = iso(-1.2, 0.72, hallZ + hallH);
    const b = iso(1.2, 0.72, hallZ + hallH);
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  let roofZ = hallZ + hallH;
  if (lv >= 4) {
    // Lower sweeping roof, then an upper storey.
    roof(ctx, { w: 2.75, h: 2.0, z: roofZ, rise: 13, overhang: 0.38, color: roundRoof, ridge: 'gold', sag: 3.5, lanterns: lv >= 5 ? 2 : 0 });
    roofZ += 9;
    box(ctx, 0, -0.25, 1.65, 1.15, roofZ, 20, walls);
    windowRight(ctx, 0, -0.25, 1.65, 1.15, roofZ + 5, 0, 0.26, 6);
    if (lv >= 5) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1.2;
      const p = iso(0.83, 0.32, roofZ);
      const q = iso(0.83, 0.32, roofZ + 20);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    roofZ += 20;
  }
  if (lv >= 5) {
    roof(ctx, { w: 2.15, h: 1.55, z: roofZ, rise: 13, overhang: 0.4, color: roundRoof, ridge: 'gold', sag: 3, lanterns: 2 });
    roofZ += 9;
    box(ctx, 0, -0.25, 1.2, 0.9, roofZ, 17, walls);
    roofZ += 17;
  }

  roof(ctx, {
    w: lv >= 4 ? 2.05 : lv === 3 ? 2.2 : 2.0,
    h: lv >= 4 ? 1.5 : 1.55,
    z: roofZ,
    rise: lv === 1 ? 15 : 15 + lv * 0.8,
    overhang: lv === 1 ? 0.14 : 0.34,
    color: lv === 1 ? '#4f7a5c' : roundRoof,
    ridge: lv >= 3 ? 'gold' : 'none',
    lanterns: lv >= 2 ? 3 : 0,
    finial: lv >= 3,
    sag: lv === 1 ? 2 : 3,
  });

  // Gatehouse towers.
  if (lv >= 3) {
    for (const side of [-1, 1]) {
      box(ctx, side * 1.5, 1.55, 0.44, 0.44, 0, 22, wallColors('#c8b394'));
      roof(ctx, { cx: side * 1.5, cy: 1.55, w: 0.5, h: 0.5, z: 22, rise: 11, overhang: 0.14, color: roundRoof, ridge: lv >= 4 ? 'gold' : 'none', lanterns: 1, sag: 1.6 });
    }
  }
  // Side wings and terraces.
  if (lv >= 3) {
    for (const side of [-1, 1]) {
      box(ctx, side * 1.38, -0.8, 0.7, 1.15, 0, 18 + (lv >= 4 ? 4 : 0), walls);
      roof(ctx, { cx: side * 1.38, cy: -0.8, w: 0.78, h: 1.2, z: 18 + (lv >= 4 ? 4 : 0), rise: 11, overhang: 0.2, color: roundRoof, ridge: 'none', lanterns: 1, sag: 2 });
    }
  }
  if (lv >= 4) {
    // Jade terrace railing in front of the upper storey.
    const y = 0.78;
    const a = iso(-1.0, y, roofZ - 12);
    const b = iso(1.0, y, roofZ - 12);
    ctx.strokeStyle = PALETTE.jade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    for (let i = 0; i <= 6; i += 1) {
      const t = i / 6;
      ctx.beginPath();
      ctx.moveTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t);
      ctx.lineTo(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - 5);
      ctx.stroke();
    }
  }

  // Courtyard life: gardens, lanterns, banners, trees.
  if (lv >= 2) {
    gardenBed(ctx, -1.25, 0.95, 1.0, 0.6, lv >= 4);
    gardenBed(ctx, 1.25, 0.95, 1.0, 0.6, lv >= 4);
  }
  stoneLantern(ctx, -1.15, 1.35);
  stoneLantern(ctx, 1.15, 1.35);
  if (lv >= 5) {
    stoneLantern(ctx, -1.65, 1.2);
    stoneLantern(ctx, 1.65, 1.2);
    // Lotus pond on the left of the courtyard.
    poly(ctx, diamondPts(0.9, 0.7, 0.6, -1.0, 1.25), '#4a9db0', rgba('#2f6f80', 0.6));
    for (const [lx, ly] of [[-1.15, 1.2], [-0.85, 1.32], [-1.0, 1.08]]) {
      const p = iso(lx, ly, 1.2);
      ctx.fillStyle = '#3f8f4f';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 4, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffc0d6';
      ctx.beginPath();
      ctx.arc(p.x + 1, p.y - 1, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  treeAt(ctx, iso(-1.55, 1.15), lv >= 4 ? 0.72 : 0.55);
  if (lv >= 4) treeAt(ctx, iso(1.55, 1.15), 0.6);
  banner(ctx, iso(-1.75, 0.2).x, iso(-1.75, 0.2).y, 44 + lv * 2, PALETTE.red);
  banner(ctx, iso(1.75, 0.2).x, iso(1.75, 0.2).y, 40 + lv * 2, PALETTE.red);
  if (lv >= 3) {
    lantern(ctx, iso(-0.72, 1.42).x, iso(-0.72, 1.42).y - 8, 1);
    lantern(ctx, iso(0.72, 1.42).x, iso(0.72, 1.42).y - 8, 1);
  }
  if (lv >= 5) {
    banner(ctx, iso(-1.9, 1.1).x, iso(-1.9, 1.1).y, 34, PALETTE.gold);
    banner(ctx, iso(1.9, 1.1).x, iso(1.9, 1.1).y, 34, PALETTE.gold);
  }
}

function paintHouse(ctx: Ctx, lv: number): void {
  const roofColor = lv >= 5 ? PALETTE.tileBlue : lv >= 3 ? PALETTE.tileGreen : lv === 2 ? '#749a6a' : PALETTE.thatch;
  const walls = wallColors(lv >= 4 ? '#e6d4b2' : lv >= 2 ? PALETTE.woodLight : '#9c7a4f');
  const stone = { left: PALETTE.stoneLight, right: PALETTE.stone, top: PALETTE.stoneLight };

  plot(ctx, 2, 2, lv >= 3 ? '#c6b391' : '#ab8a62', '#8d7350');

  // L1: a rural hut with a fenced yard and a woodpile.
  if (lv === 1) {
    fenceLine(ctx, -0.85, 0.9, 0.85, 0.9, 0);
    fenceLine(ctx, -0.85, 0.9, -0.85, -0.2, 0);
    for (let i = 0; i < 4; i += 1) {
      const p = iso(0.55 + (i % 2) * 0.16, 0.62 + Math.floor(i / 2) * 0.12, 2 + Math.floor(i / 2) * 4);
      ctx.fillStyle = '#a9743f';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78502a';
      ctx.stroke();
    }
    box(ctx, 0, 0, 1.05, 0.9, 0, 16, walls);
    door(ctx, 0, 0, 1.05, 0.9, 0, 0, 0.26, 12);
    windowRight(ctx, 0, 0, 1.05, 0.9, 6, -0.28, 0.18, 5);
    roof(ctx, { w: 1.2, h: 1.05, z: 16, rise: 15, overhang: 0.24, color: roofColor, sag: 2.6 });
    ctx.fillStyle = '#6d7f3c';
    ctx.beginPath();
    ctx.ellipse(iso(-0.5, 0.55).x, iso(-0.5, 0.55).y, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Shared stone plinth.
  box(ctx, 0, 0, 1.24, 1.02, 0, lv >= 3 ? 6 : 3, stone);
  const baseZ = lv >= 3 ? 6 : 3;
  box(ctx, 0, 0, 1.1, 0.95, baseZ, 20, walls);
  door(ctx, 0, 0, 1.1, 0.95, baseZ, 0, lv >= 4 ? 0.3 : 0.26, 13);
  windowRight(ctx, 0, 0, 1.1, 0.95, baseZ + 6, -0.28, 0.2, 6);
  windowLeft(ctx, 0, 0, 1.1, 0.95, baseZ + 6, 0.22, 0.18, 6);
  // Red corner posts.
  for (const gx of [-0.46, 0.46]) box(ctx, gx, 0.44, 0.07, 0.07, baseZ, 20, wallColors('#b5432f'));

  // L2: tiled roof, small well and garden.
  if (lv === 2) {
    roof(ctx, { w: 1.22, h: 1.06, z: baseZ + 20, rise: 15, overhang: 0.26, color: roofColor, sag: 2.6 });
    gardenBed(ctx, -0.55, 0.62, 0.55, 0.4);
    // Well.
    const w = iso(0.62, 0.55, 0);
    ctx.fillStyle = '#8f8776';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y - 3, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d574a';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#2f6f80';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y - 4, 5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const dx of [-6, 6]) {
      ctx.strokeStyle = '#6b4a26';
      ctx.beginPath();
      ctx.moveTo(w.x + dx, w.y - 3);
      ctx.lineTo(w.x + dx, w.y - 16);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a6a3f';
    ctx.beginPath();
    ctx.moveTo(w.x - 9, w.y - 15);
    ctx.lineTo(w.x, w.y - 21);
    ctx.lineTo(w.x + 9, w.y - 15);
    ctx.closePath();
    ctx.fill();
    return;
  }

  // L3+: courtyard walls, gate, lantern and tree.
  box(ctx, -0.9, 0.72, 0.34, 0.14, 0, 10, wallColors('#c9b08b'));
  box(ctx, 0.9, 0.72, 0.34, 0.14, 0, 10, wallColors('#c9b08b'));
  box(ctx, -0.92, 0.05, 0.12, 1.3, 0, 10, wallColors('#c9b08b'));
  box(ctx, 0.92, 0.05, 0.12, 1.3, 0, 10, wallColors('#c9b08b'));
  gardenBed(ctx, -0.58, 0.6, 0.55, 0.42, lv >= 4);
  stoneLantern(ctx, 0.62, 0.58);
  treeAt(ctx, iso(-0.62, -0.62), lv >= 5 ? 0.7 : 0.5);

  let roofZ = baseZ + 20;
  if (lv >= 5) {
    // Noble residence: lower sweeping roof plus an upper pavilion.
    roof(ctx, { w: 1.5, h: 1.2, z: roofZ, rise: 12, overhang: 0.3, color: roofColor, ridge: 'jade', sag: 2.6, lanterns: 1 });
    roofZ += 7;
    box(ctx, 0, -0.08, 0.78, 0.66, roofZ, 13, walls);
    windowRight(ctx, 0, -0.08, 0.78, 0.66, roofZ + 3, 0, 0.18, 5);
    roofZ += 13;
    roof(ctx, { w: 0.92, h: 0.78, z: roofZ, rise: 12, overhang: 0.2, color: PALETTE.tileGreen, ridge: 'gold', lanterns: 1, sag: 2 });
    // Gatehouse and pond.
    box(ctx, 0, 0.95, 0.44, 0.3, 0, 14, wallColors('#c9b08b'));
    roof(ctx, { cx: 0, cy: 0.95, w: 0.5, h: 0.36, z: 14, rise: 8, overhang: 0.1, color: PALETTE.tileGreen, ridge: 'gold', sag: 1.2 });
    poly(ctx, diamondPts(0.55, 0.42, 0.5, 0.62, 0.72), '#4a9db0', rgba('#2f6f80', 0.6));
    ctx.fillStyle = '#3f8f4f';
    ctx.beginPath();
    ctx.ellipse(iso(0.6, 0.7, 1.4).x, iso(0.6, 0.7, 1.4).y, 3.6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    banner(ctx, iso(0.86, -0.15).x, iso(0.86, -0.15).y, 30, PALETTE.red);
  } else {
    roof(ctx, { w: 1.24, h: 1.06, z: roofZ, rise: 15, overhang: 0.26, color: roofColor, ridge: lv >= 4 ? 'jade' : 'none', sag: 2.6, lanterns: lv >= 4 ? 2 : 0 });
    if (lv >= 4) {
      // Merchant shopfront: awning, crates and a hanging sign.
      const a = iso(-0.9, 0.48, 15);
      const b = iso(0.15, 0.48, 15);
      ctx.fillStyle = rgba('#e53935', 0.85);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(b.x, b.y + 8);
      ctx.lineTo(a.x, a.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 1;
      ctx.stroke();
      crateStack(ctx, 0.45, 0.48, 0, 3);
      barrelProp(ctx, 0.78, 0.15, 0);
      banner(ctx, iso(-0.86, 0.6).x, iso(-0.86, 0.6).y, 28, PALETTE.gold);
    }
  }
}

function paintPaddy(ctx: Ctx, lv: number): void {
  const terraces = lv >= 4 ? 3 : lv >= 2 ? 2 : 1;
  const ripe = lv >= 5;
  plot(ctx, 2, 2, '#6f5d3d', '#574a30');

  for (let t = 0; t < terraces; t++) {
    const z = t * 5;
    const shrink = 1 - t * 0.1;
    const offset = 0.18 - t * 0.14;
    const w = 1.76 * shrink;
    const h = 1.6 * shrink;
    const waterColor = t % 2 ? '#4f9e8e' : '#5fb0a0';
    poly(ctx, diamondPts(w, h, z, 0, offset), waterColor, rgba('#2f5f4c', 0.45));
    // Sky reflections on the flooded field.
    ctx.strokeStyle = rgba('#c9f3e6', 0.4);
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i += 1) {
      const p = iso(-0.35 + i * 0.3, offset + 0.35, z + 0.6);
      ctx.beginPath();
      ctx.moveTo(p.x - 6, p.y);
      ctx.lineTo(p.x + 6, p.y);
      ctx.stroke();
    }
    // Rice rows.
    const rows = ripe ? 6 : 4 + t;
    for (let r = 0; r < rows; r += 1) {
      const rowY = offset - h / 2 + 0.2 + (r / rows) * (h - 0.4);
      const a = iso(-w / 2 + 0.1, rowY, z + 0.5);
      const b = iso(w / 2 - 0.1, rowY, z + 0.5);
      ctx.strokeStyle = rgba('#a9e6cf', 0.5);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      for (let i = 0; i < (ripe ? 6 : 4); i += 1) {
        const t2 = (i + 0.35) / (ripe ? 6 : 4);
        const px = a.x + (b.x - a.x) * t2;
        const py = a.y + (b.y - a.y) * t2;
        ctx.strokeStyle = ripe ? '#d9b53d' : '#69b84a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + (ripe ? 0.4 : 1.2), py - (ripe ? 5.4 : 4));
        ctx.stroke();
        if (ripe) {
          ctx.fillStyle = '#e8c65a';
          ctx.beginPath();
          ctx.arc(px + 0.4, py - 5.6, 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    poly(ctx, diamondPts(w + 0.07, h + 0.07, z, 0, offset), 'rgba(0,0,0,0)', rgba('#6b5637', 0.65), 1.6);
  }

  if (lv >= 2) {
    // Field hut.
    box(ctx, -0.62, -0.5, 0.4, 0.34, 0, 10, wallColors(PALETTE.woodLight));
    roof(ctx, { cx: -0.62, cy: -0.5, w: 0.46, h: 0.4, z: 10, rise: 8, overhang: 0.12, color: lv >= 4 ? PALETTE.thatch : '#8a6a3f', sag: 1.5 });
  }
  if (lv >= 3) {
    // Scarecrow and tools.
    const p = iso(0.5, -0.35, 1);
    ctx.strokeStyle = PALETTE.wood;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - 14);
    ctx.moveTo(p.x - 6, p.y - 10);
    ctx.lineTo(p.x + 6, p.y - 10);
    ctx.stroke();
    ctx.fillStyle = '#c9b08b';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 15, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a3f';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 17, 4.4, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (lv >= 4) {
    // Water wheel beside the terrace.
    const p = iso(0.68, 0.62, 8);
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + Math.cos(a) * 11, p.y + Math.sin(a) * 11);
      ctx.strokeStyle = PALETTE.wood;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.strokeStyle = rgba('#d6f7ff', 0.6);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p.x - 12, p.y + 12);
    ctx.lineTo(p.x + 12, p.y + 12);
    ctx.stroke();
  }
  if (lv >= 3) {
    // Baskets and a worker in the field.
    for (let i = 0; i < 2; i += 1) {
      const p = iso(-0.4 + i * 0.3, 0.55, 1);
      ctx.fillStyle = '#b8834f';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 4, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7c552c';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    personProp(ctx, 0.25, 0.15, 2, '#5b8f3c', '#d9bd7c');
  }
  if (lv >= 5) {
    // Golden harvest: more workers, a footbridge and a lantern.
    personProp(ctx, -0.35, 0.02, 2, '#4f86a8', '#e8d6b0');
    personProp(ctx, 0.55, -0.12, 2, '#5b8f3c', '#d9bd7c');
    const a = iso(-0.5, 0.75, 12);
    const b = iso(-0.1, 0.75, 12);
    ctx.strokeStyle = '#8a6238';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = '#c9a06a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 2);
    ctx.lineTo(b.x, b.y - 2);
    ctx.stroke();
  }
  lantern(ctx, iso(-0.7, 0.7).x, iso(-0.7, 0.7).y - 10, lv >= 4 ? 0.8 : 0.7);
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

interface CitizenLook {
  robe: string;
  robeDark: string;
  trim: string;
  hat: 'straw' | 'round' | 'scarf' | 'headband' | 'helmet' | 'monk' | 'none';
  hatColor: string;
  prop: 'hoe' | 'basket' | 'axe' | 'pick' | 'hammer' | 'staff' | 'spear' | 'sack' | 'none';
  small?: boolean;
}

const CITIZEN_LOOKS: Record<string, CitizenLook> = {
  farmer: { robe: '#5f9440', robeDark: '#46702f', trim: '#d8c58f', hat: 'straw', hatColor: '#d9bd7c', prop: 'hoe' },
  farmerWoman: { robe: '#4f86a8', robeDark: '#3b6682', trim: '#ffc0d6', hat: 'scarf', hatColor: '#e8d6b0', prop: 'basket' },
  merchant: { robe: '#2b8fae', robeDark: '#1f6c85', trim: '#ffc83d', hat: 'round', hatColor: '#37475c', prop: 'sack' },
  artisan: { robe: '#c99455', robeDark: '#9a6f3c', trim: '#fff4dc', hat: 'headband', hatColor: '#e53935', prop: 'hammer' },
  woodcutter: { robe: '#7a5a38', robeDark: '#5a4128', trim: '#c9b08b', hat: 'headband', hatColor: '#4d6b3a', prop: 'axe' },
  miner: { robe: '#6b5f52', robeDark: '#4d453b', trim: '#ffc83d', hat: 'headband', hatColor: '#8a6a3f', prop: 'pick' },
  builder: { robe: '#b78a58', robeDark: '#8a653c', trim: '#fff4dc', hat: 'straw', hatColor: '#e0c78a', prop: 'hammer' },
  monk: { robe: '#e08a3a', robeDark: '#b3662a', trim: '#ffe0aa', hat: 'monk', hatColor: '#e8b06a', prop: 'staff' },
  child: { robe: '#d95c6f', robeDark: '#a83f50', trim: '#ffd76a', hat: 'none', hatColor: '#3a2a1b', prop: 'none', small: true },
  guard: { robe: '#a82724', robeDark: '#7d1d1b', trim: '#ffc83d', hat: 'helmet', hatColor: '#8f2b28', prop: 'spear' },
};

/** A small but complete person: head, hair/hat, robe, arms, legs and a tool. */
export function paintCitizen(role: string, frame = 0): HTMLCanvasElement {
  const look = CITIZEN_LOOKS[role] ?? CITIZEN_LOOKS.farmer;
  const canvas = document.createElement('canvas');
  const s = 3;
  canvas.width = 24 * s;
  canvas.height = 38 * s;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(s, s);
  const stride = frame % 2 === 0 ? 1 : -1;
  const cx = 12;
  const top = look.small ? 20 : 18;

  // Soft shadow.
  ctx.fillStyle = 'rgba(16,30,50,0.24)';
  ctx.beginPath();
  ctx.ellipse(cx, 35, 6, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs.
  ctx.strokeStyle = '#3a2c22';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx - 1.6, 28);
  ctx.lineTo(cx - 2.4 - stride * 1.4, 34);
  ctx.moveTo(cx + 1.6, 28);
  ctx.lineTo(cx + 2.4 + stride * 1.4, 34);
  ctx.stroke();

  // Robe / tunic.
  const grd = ctx.createLinearGradient(cx - 6, top, cx + 6, 32);
  grd.addColorStop(0, look.robe);
  grd.addColorStop(1, look.robeDark);
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.moveTo(cx - 4.4, top + 2);
  ctx.quadraticCurveTo(cx, top, cx + 4.4, top + 2);
  ctx.lineTo(cx + 5.6, 29);
  ctx.quadraticCurveTo(cx, 31.4, cx - 5.6, 29);
  ctx.closePath();
  ctx.fill();
  // Sash.
  ctx.fillStyle = look.trim;
  ctx.fillRect(cx - 4.6, 23.4, 9.2, 1.7);
  // Collar.
  ctx.strokeStyle = look.trim;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 2.6, top + 1.6);
  ctx.lineTo(cx, top + 5.6);
  ctx.lineTo(cx + 2.6, top + 1.6);
  ctx.stroke();

  // Arms, one carrying the tool.
  ctx.strokeStyle = look.robeDark;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(cx - 4.4, top + 4);
  ctx.lineTo(cx - 6.2, top + 11 - stride * 0.8);
  ctx.moveTo(cx + 4.4, top + 4);
  ctx.lineTo(cx + 6.2, top + 11 + stride * 0.8);
  ctx.stroke();
  ctx.fillStyle = '#f0c9a0';
  ctx.beginPath();
  ctx.arc(cx - 6.3, top + 11.4 - stride * 0.8, 1.2, 0, Math.PI * 2);
  ctx.arc(cx + 6.3, top + 11.4 + stride * 0.8, 1.2, 0, Math.PI * 2);
  ctx.fill();

  // Head and hair.
  ctx.fillStyle = '#f2cda4';
  ctx.beginPath();
  ctx.arc(cx, top - 3.4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f2119';
  ctx.beginPath();
  ctx.arc(cx, top - 4.6, 3.4, Math.PI * 0.95, Math.PI * 2.02);
  ctx.fill();

  // Hats.
  ctx.fillStyle = look.hatColor;
  if (look.hat === 'straw') {
    ctx.beginPath();
    ctx.ellipse(cx, top - 5.6, 7, 2.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 4.2, top - 6);
    ctx.quadraticCurveTo(cx, top - 11.4, cx + 4.2, top - 6);
    ctx.closePath();
    ctx.fill();
  } else if (look.hat === 'round') {
    ctx.beginPath();
    ctx.ellipse(cx, top - 6, 3.6, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffc83d';
    ctx.fillRect(cx - 0.6, top - 9, 1.2, 3);
  } else if (look.hat === 'scarf') {
    ctx.beginPath();
    ctx.moveTo(cx - 4, top - 3);
    ctx.quadraticCurveTo(cx, top - 8.4, cx + 4, top - 3);
    ctx.lineTo(cx + 2, top - 0.6);
    ctx.lineTo(cx - 2, top - 0.6);
    ctx.closePath();
    ctx.fill();
  } else if (look.hat === 'headband') {
    ctx.fillRect(cx - 3.6, top - 5.4, 7.2, 1.5);
  } else if (look.hat === 'helmet') {
    ctx.beginPath();
    ctx.arc(cx, top - 4.2, 4.1, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 4.2, top - 4.6, 8.4, 1.4);
    ctx.fillStyle = '#ffc83d';
    ctx.beginPath();
    ctx.moveTo(cx, top - 9.4);
    ctx.lineTo(cx + 1.4, top - 6.6);
    ctx.lineTo(cx - 1.4, top - 6.6);
    ctx.closePath();
    ctx.fill();
  } else if (look.hat === 'monk') {
    ctx.fillStyle = '#e8b06a';
    ctx.beginPath();
    ctx.arc(cx, top - 4.2, 3.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tools.
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 1.5;
  if (look.prop === 'staff') {
    ctx.beginPath();
    ctx.moveTo(cx + 7, top + 6);
    ctx.lineTo(cx + 7, 35);
    ctx.stroke();
    ctx.fillStyle = '#ffc83d';
    ctx.beginPath();
    ctx.arc(cx + 7, top + 5, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (look.prop === 'spear') {
    ctx.beginPath();
    ctx.moveTo(cx + 6.6, 4);
    ctx.lineTo(cx + 6.6, 35);
    ctx.stroke();
    ctx.fillStyle = '#d7dde6';
    ctx.beginPath();
    ctx.moveTo(cx + 6.6, 1.4);
    ctx.lineTo(cx + 8, 5);
    ctx.lineTo(cx + 5.2, 5);
    ctx.closePath();
    ctx.fill();
  } else if (look.prop === 'axe' || look.prop === 'pick') {
    ctx.beginPath();
    ctx.moveTo(cx - 7, top + 7);
    ctx.lineTo(cx - 9, top + 15);
    ctx.stroke();
    ctx.fillStyle = '#b9c2cc';
    if (look.prop === 'axe') {
      ctx.beginPath();
      ctx.moveTo(cx - 9, top + 14);
      ctx.lineTo(cx - 5.4, top + 15.4);
      ctx.lineTo(cx - 7, top + 16.6);
      ctx.closePath();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 11.6, top + 14);
      ctx.lineTo(cx - 6.4, top + 16.6);
      ctx.lineTo(cx - 7.6, top + 12);
      ctx.closePath();
    }
    ctx.fill();
  } else if (look.prop === 'hoe') {
    ctx.beginPath();
    ctx.moveTo(cx + 6.4, top + 8);
    ctx.lineTo(cx + 7.6, 34);
    ctx.stroke();
    ctx.strokeStyle = '#9aa4ad';
    ctx.beginPath();
    ctx.moveTo(cx + 7.2, 34);
    ctx.lineTo(cx + 10, 35.4);
    ctx.stroke();
  } else if (look.prop === 'hammer') {
    ctx.beginPath();
    ctx.moveTo(cx + 6, top + 9);
    ctx.lineTo(cx + 7, 20);
    ctx.stroke();
    ctx.fillStyle = '#8e97a1';
    ctx.fillRect(cx + 5.4, top + 7, 4, 2.4);
  } else if (look.prop === 'basket') {
    ctx.fillStyle = '#b8834f';
    ctx.beginPath();
    ctx.ellipse(cx - 7.4, top + 14, 3.4, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c552c';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  } else if (look.prop === 'sack') {
    ctx.fillStyle = '#d9c7a0';
    ctx.beginPath();
    ctx.ellipse(cx + 7, top + 15, 3.6, 4.4, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a98f66';
    ctx.stroke();
  }
  return canvas;
}

/** A grass tuft used by the ground-detail layer. */
export function paintTuftSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 28;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(16, 24);
  const blades: [number, number, string][] = [
    [-6, -10, '#5d9c44'], [-3, -15, '#6cae4f'], [0, -18, '#7cbd5b'], [3, -14, '#68a94c'], [6, -9, '#578f3f'],
  ];
  for (const [bx, by, color] of blades) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(bx * 0.4, by * 0.6, bx, by);
    ctx.stroke();
  }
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

/** Tiling grass grain, laid over the meadow to hide flat fills. */
export function paintGrassNoise(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const colors = ['#4f8a3a', '#5d9c44', '#6cae4f', '#7cbd5b', '#8fce67', '#3f7a32'];
  for (let i = 0; i < 3200; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.strokeStyle = colors[i % colors.length];
    ctx.globalAlpha = 0.18 + Math.random() * 0.3;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 2.4, y - 1 - Math.random() * 2.6);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.1;
  for (let i = 0; i < 900; i += 1) {
    ctx.fillStyle = i % 2 ? '#d8ef9a' : '#2f5f2a';
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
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

export function paintTreeSprite(kind: 'sakura' | 'pine' | 'bamboo' | 'common', variant = 0): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(48, 108);
  if (kind === 'sakura') treeSakura(ctx, 0, 0, 1.3, variant);
  else if (kind === 'pine') treePine(ctx, 0, 0, 1.5, variant);
  else if (kind === 'bamboo') treeBamboo(ctx, 0, 0, 1.55, variant);
  else treeCommon(ctx, 0, 0, 1.4, variant);
  return canvas;
}

export function paintBushSprite(variant = 0): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 40;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(24, 32);
  bushProp(ctx, 0, 0, 1.5, variant);
  return canvas;
}

export function paintFlowerSprite(variant = 0): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 40;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(20, 26);
  flowerPatch(ctx, 0, 0, 1.5, variant);
  return canvas;
}

export function paintReedSprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 40;
  canvas.height = 44;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(20, 38);
  reedProp(ctx, 0, 0, 1.7);
  return canvas;
}

export function paintRockSprite(variant = 0): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 56;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(32, 46);
  rockProp(ctx, 0, 0, 1.4, variant);
  return canvas;
}

export function paintLilySprite(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 44;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.translate(22, 18);
  const pads: [number, number, number][] = [[-5, 2, 7], [6, -2, 6], [0, 6, 5.5]];
  for (const [px, py, r] of pads) {
    ctx.fillStyle = '#3f8f4f';
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.6, 0, 0.3, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,70,40,0.5)';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  ctx.fillStyle = '#ffc0d6';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(-5 + Math.cos(a) * 3.6, 2 + Math.sin(a) * 2.4, 2.4, 1.3, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(-5, 2, 1.3, 0, Math.PI * 2);
  ctx.fill();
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
