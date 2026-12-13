/**
 * Renders the provisional Android icon and splash screens.
 *
 * Art only: no text, no external files. The emblem is the gold jade seal that
 * also sits in the web favicon, so the app and the game share one identity.
 *
 * Usage: node scripts/android-art.mjs
 * Output: android/app/src/main/res (icons and splash for every density)
 */
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const RES = path.join('android', 'app', 'src', 'main', 'res');

const INK = '#0b1522';
const INK_2 = '#14243d';
const GOLD = '#ffc83d';
const GOLD_DEEP = '#d9a326';
const JADE = '#20c997';

/** Emblem: a palace gate inside a seal ring, with a jade cabochon. */
function emblem(scale = 1, stroke = 16) {
  return `
    <g transform="scale(${scale})" fill="none" stroke="${GOLD}" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="512" cy="512" r="330" stroke-width="${stroke}" opacity=".9"/>
      <circle cx="512" cy="512" r="296" stroke-width="${stroke * 0.25}" opacity=".45"/>
      <path d="M300 380 H724" stroke-width="${stroke * 1.5}"/>
      <path d="M284 428 H740" stroke-width="${stroke}"/>
      <path d="M336 428 V690" stroke-width="${stroke * 1.4}"/>
      <path d="M688 428 V690" stroke-width="${stroke * 1.4}"/>
      <path d="M256 690 H768" stroke-width="${stroke * 1.2}"/>
      <path d="M300 380 L340 320 H684 L724 380" stroke-width="${stroke * 0.9}" opacity=".9"/>
      <circle cx="512" cy="545" r="74" fill="${JADE}" stroke="${GOLD}" stroke-width="${stroke * 0.9}"/>
    </g>`;
}

function iconSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
    <defs>
      <radialGradient id="bg" cx="50%" cy="38%" r="78%">
        <stop offset="0%" stop-color="${INK_2}"/>
        <stop offset="100%" stop-color="${INK}"/>
      </radialGradient>
    </defs>
    <rect width="1024" height="1024" fill="url(#bg)"/>
    ${emblem(0.92)}
  </svg>`;
}

function foregroundSvg(size) {
  // Safe zone: the emblem stays inside the middle 66 % of the canvas.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
    ${emblem(0.62, 20)}
  </svg>`;
}

function splashSvg(w, h) {
  const s = Math.min(w, h) * 0.00072;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <radialGradient id="bg" cx="50%" cy="40%" r="80%">
        <stop offset="0%" stop-color="${INK_2}"/>
        <stop offset="100%" stop-color="${INK}"/>
      </radialGradient>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#bg)"/>
    <g transform="translate(${w / 2}, ${h * 0.44}) scale(${s}) translate(-512, -512)">${emblem(1, 14)}</g>
    <g opacity=".22" fill="${GOLD_DEEP}">
      <path d="M0 ${h * 0.72} L${w * 0.18} ${h * 0.62} L${w * 0.34} ${h * 0.69} L${w * 0.52} ${h * 0.6} L${w * 0.72} ${h * 0.68} L${w * 0.86} ${h * 0.61} L${w} ${h * 0.7} V${h} H0 Z"/>
    </g>
  </svg>`;
}

const ICONS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const FOREGROUND = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };
const PORT = { mdpi: [320, 480], hdpi: [480, 800], xhdpi: [720, 1280], xxhdpi: [960, 1600], xxxhdpi: [1280, 1920] };

const jobs = [];
for (const [density, size] of Object.entries(ICONS)) {
  jobs.push({ svg: iconSvg(size), w: size, h: size, out: path.join(RES, `mipmap-${density}`, 'ic_launcher.png') });
  jobs.push({ svg: iconSvg(size), w: size, h: size, out: path.join(RES, `mipmap-${density}`, 'ic_launcher_round.png') });
}
for (const [density, size] of Object.entries(FOREGROUND)) {
  jobs.push({
    svg: foregroundSvg(size),
    w: size,
    h: size,
    out: path.join(RES, `mipmap-${density}`, 'ic_launcher_foreground.png'),
    transparent: true,
  });
}
for (const [density, [w, h]] of Object.entries(PORT)) {
  jobs.push({ svg: splashSvg(w, h), w, h, out: path.join(RES, `drawable-port-${density}`, 'splash.png') });
  jobs.push({ svg: splashSvg(h, w), w: h, h: w, out: path.join(RES, `drawable-land-${density}`, 'splash.png') });
}
jobs.push({ svg: splashSvg(1280, 1920), w: 1280, h: 1920, out: path.join(RES, 'drawable', 'splash.png') });

rmSync(path.join(RES, 'drawable-v24', 'ic_launcher_foreground.xml'), { force: true });

const browser = await chromium.launch();
const page = await browser.newPage();
for (const job of jobs) {
  await page.setViewportSize({ width: job.w, height: job.h });
  await page.setContent(
    `<html><body style="margin:0;background:${job.transparent ? 'transparent' : INK}">${job.svg}</body></html>`,
  );
  mkdirSync(path.dirname(job.out), { recursive: true });
  await page.screenshot({ path: job.out, omitBackground: !!job.transparent, clip: { x: 0, y: 0, width: job.w, height: job.h } });
}
await browser.close();
console.log(`icon and splash rendered: ${jobs.length} files`);
