#!/usr/bin/env node
/**
 * Screenshots for the public site, at every width the brief lists.
 * Needs a running site and an installed browser: it is meant for CI.
 *   E2E_BASE_URL=http://127.0.0.1:3004 node scripts/screenshots.mjs
 */
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const base = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3004';
const widths = [320, 375, 390, 430, 768, 1024, 1440, 1920];
const pages = [
  ['home', '/'],
  ['catalogo', '/catalogo'],
  ['quiz', '/quiz'],
  ['fragranze', '/fragranze'],
  ['preferiti', '/preferiti'],
  ['laboratorio', '/laboratorio-3d'],
  ['matrimoni', '/matrimoni'],
  ['bomboniere', '/bomboniere'],
];

mkdirSync('screenshots', { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();

for (const width of widths) {
  await page.setViewportSize({ width, height: 900 });
  for (const [name, path] of pages) {
    await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: `screenshots/${name}-${width}.png`, fullPage: true });
  }
}

const productLink = await page.goto(`${base}/catalogo`, { waitUntil: 'domcontentloaded' });
void productLink;
await page.locator('a[href*="/candela/"]').first().click();
await page.waitForLoadState('networkidle');
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: 'screenshots/scheda-390.png', fullPage: true });

await browser.close();
console.log('Screenshots written to screenshots/.');
