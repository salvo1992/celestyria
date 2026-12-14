#!/usr/bin/env node
/**
 * Screenshots for the public site, at every width the brief lists.
 * Needs a running site and an installed browser: it is meant for CI.
 *   E2E_BASE_URL=http://127.0.0.1:3004 node scripts/screenshots.mjs
 *
 * Output:
 *   screenshots/<page>-<width>.png            viewport, one per width
 *   screenshots/full-<page>-<width>.png       full page at 390 and 1440
 *   screenshots/console-report.json           console errors and failed requests
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const base = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:3004';
const viewports = [
  [320, 720],
  [375, 812],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
];

const core = [
  ['home', '/'],
  ['catalogo', '/catalogo'],
  ['collezioni', '/collezioni'],
  ['candela', '/catalogo'], // resolved to the first product below
  ['configuratore', '/crea-la-tua-candela'],
  ['richiedi-prenotazione', '/richiedi-prenotazione'],
  ['richiedi-preventivo', '/richiedi-preventivo'],
  ['preferiti', '/preferiti'],
  ['quiz', '/quiz'],
  ['fragranze', '/fragranze'],
  ['galleria', '/galleria'],
];

const all = [
  ...core.filter(([name]) => name !== 'candela'),
  ['candela', '/catalogo'],
  ['matrimoni', '/matrimoni'],
  ['cerimonie', '/cerimonie'],
  ['bomboniere', '/bomboniere'],
  ['regali-aziendali', '/regali-aziendali'],
  ['laboratorio', '/laboratorio-3d'],
  ['contatti', '/contatti'],
  ['login', '/login'],
  ['registrazione', '/register'],
  ['privacy', '/privacy-policy'],
  ['inglese', '/en'],
];

const fullPagePages = new Set(['home', 'catalogo', 'candela', 'fragranze', 'matrimoni', 'bomboniere']);

mkdirSync('screenshots', { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({ reducedMotion: 'reduce' });
const page = await context.newPage();

const problems = [];
page.on('console', (message) => {
  if (message.type() === 'error') problems.push({ type: 'console', url: page.url(), text: message.text() });
});
page.on('requestfailed', (request) => {
  problems.push({ type: 'request', url: request.url(), text: request.failure()?.errorText ?? 'failed' });
});

// Resolve a real product page from the seeded catalogue.
let productPath = '/candela/luce-d-autunno';
await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${base}/catalogo`, { waitUntil: 'domcontentloaded' });
const productHref = await page.locator('a[href*="/candela/"]').first().getAttribute('href');
if (productHref) productPath = productHref;

async function shot(name, path, width, height, fullPage = false) {
  await page.setViewportSize({ width, height });
  await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
  await page.screenshot({
    path: `screenshots/${fullPage ? 'full-' : ''}${name}-${width}.png`,
    fullPage,
    animations: 'disabled',
  });
}

for (const [width, height] of viewports) {
  for (const [name, path] of core) {
    await shot(name, name === 'candela' ? productPath : path, width, height);
  }
}

for (const width of [390, 1440]) {
  const height = width === 390 ? 844 : 900;
  for (const [name, path] of all) {
    await shot(name, name === 'candela' ? productPath : path, width, height);
  }
  for (const [name, path] of all.filter(([name]) => fullPagePages.has(name))) {
    await shot(name, name === 'candela' ? productPath : path, width, height, true);
  }
}

// The advanced configurator: switch the tab before the shot.
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(`${base}/crea-la-tua-candela`, { waitUntil: 'networkidle' });
const advancedTab = page.getByRole('tab', { name: /avanzata|advanced/i });
if (await advancedTab.count()) {
  await advancedTab.first().click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'screenshots/configuratore-avanzato-1440.png', animations: 'disabled' });
}
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: 'screenshots/configuratore-avanzato-390.png', animations: 'disabled' });

writeFileSync('screenshots/console-report.json', JSON.stringify(problems, null, 2));
await browser.close();
console.log(`Screenshots written to screenshots/. Console and request problems: ${problems.length}.`);
