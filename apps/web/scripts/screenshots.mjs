#!/usr/bin/env node
/**
 * Screenshots for the public site, at every width the brief lists.
 * Needs a running site and an installed browser: it is meant for CI.
 *   E2E_BASE_URL=http://127.0.0.1:3004 node scripts/screenshots.mjs
 *
 * Output:
 *   screenshots/<page>-<width>.png            viewport, one per width
 *   screenshots/full-<page>-<width>.png       full page at 390 and 1440
 *   screenshots/console-report.json           console errors, failed requests, page errors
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
// Accept only necessary cookies so the banner does not cover the pages.
await context.addInitScript(() => {
  window.localStorage.setItem(
    'celestyria:consent:v2026-01',
    JSON.stringify({ statistics: false, marketing: false, savedAt: '2026-12-14T00:00:00.000Z' }),
  );
});
const page = await context.newPage();

const problems = [];
const failures = [];
page.on('console', (message) => {
  if (message.type() === 'error') problems.push({ type: 'console', url: page.url(), text: message.text() });
});
page.on('pageerror', (error) => {
  problems.push({ type: 'pageerror', url: page.url(), text: error.message });
});
page.on('requestfailed', (request) => {
  problems.push({ type: 'request', url: request.url(), text: request.failure()?.errorText ?? 'failed' });
});

// Resolve a real product page from the seeded catalogue.
let productPath = '/candela/luce-d-autunno';
await page.setViewportSize({ width: 390, height: 844 });
try {
  await page.goto(`${base}/catalogo`, { waitUntil: 'load', timeout: 45000 });
  const productHref = await page.locator('a[href*="/candela/"]').first().getAttribute('href', { timeout: 8000 });
  if (productHref) productPath = productHref;
} catch (error) {
  failures.push({ step: 'resolve product', text: String(error).slice(0, 300) });
}

async function shot(name, path, width, height, fullPage = false) {
  const file = `screenshots/${fullPage ? 'full-' : ''}${name}-${width}.png`;
  try {
    await page.setViewportSize({ width, height });
    await page.goto(`${base}${path}`, { waitUntil: 'load', timeout: 45000 });
    await page.waitForTimeout(500);
    await page.evaluate(async () => {
      await document.fonts.ready;
      // Scroll through the page so lazy images are requested before the shot.
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise((resolve) => setTimeout(resolve, 250));
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(300);
    await page.screenshot({ path: file, fullPage, animations: 'disabled', timeout: 45000 });
  } catch (error) {
    failures.push({ file, text: String(error).slice(0, 300) });
  }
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
try {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/crea-la-tua-candela`, { waitUntil: 'load', timeout: 45000 });
  const advancedTab = page.getByRole('tab', { name: /avanzata|advanced/i });
  if (await advancedTab.count()) {
    await advancedTab.first().click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'screenshots/configuratore-avanzato-1440.png', animations: 'disabled' });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'screenshots/configuratore-avanzato-390.png', animations: 'disabled' });
  }
} catch (error) {
  failures.push({ file: 'configuratore-avanzato', text: String(error).slice(0, 300) });
}

writeFileSync('screenshots/console-report.json', JSON.stringify({ problems, failures }, null, 2));
await browser.close();
console.log(
  `Screenshots written to screenshots/. Failures: ${failures.length}. Console and request problems: ${problems.length}.`,
);
