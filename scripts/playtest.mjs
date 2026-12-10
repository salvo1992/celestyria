/**
 * Real-browser playtest for the Phase 1 vertical slice.
 * Drives the UI with real mouse clicks, then checks the resulting game state.
 * Usage: node scripts/playtest.mjs
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

mkdirSync('screenshots', { recursive: true });

const URL = process.env.PLAYTEST_URL ?? 'http://localhost:3003';
const results = { steps: [], errors: [], warnings: [], shots: [] };
const log = (step, data = '') => {
  results.steps.push({ step, data });
  console.log(`- ${step}`, data);
};

const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-gpu-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

page.on('console', (msg) => {
  if (msg.type() === 'error') results.errors.push(msg.text());
  if (msg.type() === 'warning' && /missing|unknown key/i.test(msg.text())) results.warnings.push(msg.text());
});
page.on('pageerror', (err) => results.errors.push(`PAGEERROR ${err.message}`));

const state = () => page.evaluate(() => window.__JADE__.store.getState());
const advance = (s) => page.evaluate((n) => window.__JADE__.advance(n), s);
const spot = (type) => page.evaluate((t) => window.__JADE__.findSpot(t), type);
const project = (cx, cy) => page.evaluate(([x, y]) => window.__JADE__.projectTile(x, y), [cx, cy]);
const shot = async (name) => {
  const path = `screenshots/${name}.png`;
  await page.screenshot({ path });
  results.shots.push(path);
};

async function place(type) {
  const s = await spot(type);
  if (!s) return { ok: false, reason: 'no spot' };
  const p = await project(s.cx, s.cy);
  if (!p || p.x < 60 || p.y < 120 || p.x > 1380 || p.y > 780) return { ok: false, reason: `offscreen ${JSON.stringify(p)}` };
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(250);
  const g = (await state()).game;
  return { ok: g.buildings.some((b) => b.type === type && b.x === s.x && b.y === s.y), at: s, p };
}

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForSelector('.menu-title');
await shot('01-menu');
log('menu loaded');

await page.locator('.menu-actions .btn.primary').click();
await page.waitForSelector('.new-game');
await page.locator('.new-game .modal-foot .btn.primary').click();
await page.waitForSelector('.topbar', { timeout: 20000 });
await page.waitForFunction(() => window.__JADE__?.getActiveGame()?.scene?.getScene?.('city')?.scene?.isActive?.(), null, { timeout: 20000 });
await page.waitForTimeout(1200);
await shot('02-new-city');
log('new game', JSON.stringify((await state()).game.resources));

// Build the first three buildings through the real catalog + real map clicks.
await page.locator('.bar-btn').filter({ hasText: /Costruisci|Build/i }).click();
await page.locator('.build-card[data-building="paddy"]').click();
results.paddy1 = await place('paddy');
log('place paddy', JSON.stringify(results.paddy1));

await page.locator('.bar-btn').filter({ hasText: /Costruisci|Build/i }).click();
await page.locator('.build-card[data-building="lumber"]').click();
results.lumber = await place('lumber');
log('place lumber camp', JSON.stringify(results.lumber));

await page.locator('.bar-btn').filter({ hasText: /Costruisci|Build/i }).click();
await page.locator('.build-card[data-building="house"]').click();
results.house = await place('house');
log('place house', JSON.stringify(results.house));

// Drag-paint a road next to the paddy.
const paddy = (await state()).game.buildings.find((b) => b.type === 'paddy');
if (paddy) {
  const a = await project(paddy.x, paddy.y - 1.5);
  const b = await project(paddy.x + 5, paddy.y - 1.5);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  results.roads = (await state()).game.roads.length;
  log('drag roads', `tiles=${results.roads}`);
}
await page.keyboard.press('Escape');
await page.waitForTimeout(200);

await advance(35);
await page.waitForTimeout(400);
const built = (await state()).game;
log('after 35s', JSON.stringify({ buildings: built.buildings.length, rice: Math.round(built.resources.rice), population: Math.round(built.population) }));
await shot('03-city-built');

const claim = page.locator('.quest-panel .btn.primary');
if (await claim.count()) {
  await claim.first().click();
  await page.waitForTimeout(300);
  log('quest claimed', JSON.stringify((await state()).game.quests));
}

// Palace upgrade through the building drawer.
const palace = (await state()).game.buildings.find((b) => b.type === 'palace');
await page.evaluate((id) => window.__JADE__.store.getState().selectBuilding(id), palace.id);
await page.waitForSelector('.building-panel');
await shot('04-palace-panel');
const upg = page.locator('.building-panel .upgrade-block .btn.primary');
log('palace upgrade enabled', !(await upg.isDisabled()));
await upg.click();
await advance(45);
await page.waitForTimeout(400);
await shot('05-palace-level2');
log('palace level', (await state()).game.buildings.find((b) => b.type === 'palace')?.level);

// Paddy upgrade: compare level 1 preview with level 2 result.
const p2 = (await state()).game.buildings.find((b) => b.type === 'paddy');
await page.evaluate((id) => window.__JADE__.store.getState().selectBuilding(id), p2.id);
await page.waitForTimeout(250);
await shot('06-paddy-panel-level1');
await page.locator('.building-panel .upgrade-block .btn.primary').click();
await advance(45);
await page.waitForTimeout(400);
await shot('07-paddy-level2');
log('paddy level', (await state()).game.buildings.find((b) => b.type === 'paddy')?.level);
await page.evaluate(() => window.__JADE__.store.getState().selectBuilding(null));

// Let events fire.
await advance(150);
await page.waitForTimeout(500);
const eventState = await state();
if (eventState.eventOpen) {
  await shot('08-event');
  const choice = page.locator('.event-choice:not(.blocked)').first();
  if (await choice.count()) {
    await choice.click();
    await page.waitForTimeout(400);
    log('event resolved', JSON.stringify(eventState.game.events.active?.id));
  }
} else {
  log('no event within 150s (ok, weighted)');
}

// English UI.
await page.locator('.topbar .icon-btn').last().click();
await page.waitForSelector('.settings-modal');
await page.locator('.settings-modal .lang-buttons .btn', { hasText: 'English' }).click();
await page.locator('.settings-modal .icon-btn').first().click();
await page.waitForTimeout(400);
await shot('09-english');
log('language switched', (await state()).lang);
await page.locator('.topbar .icon-btn').last().click();
await page.locator('.settings-modal .lang-buttons .btn', { hasText: 'Italiano' }).click();
await page.locator('.settings-modal .icon-btn').first().click();

// Save, reload, continue.
const before = await state();
await page.evaluate(() => window.__JADE__.store.getState().saveNow());
await page.waitForTimeout(600);
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('.menu-title');
await page.locator('.menu-actions .btn').nth(1).click();
await page.waitForSelector('.topbar', { timeout: 20000 });
await page.waitForTimeout(1500);
const after = await state();
results.save = {
  screen: after.screen,
  buildingsBefore: before.game.buildings.length,
  buildingsAfter: after.game.buildings.length,
  palaceBefore: before.game.buildings.find((b) => b.type === 'palace')?.level,
  palaceAfter: after.game.buildings.find((b) => b.type === 'palace')?.level,
  paddyAfter: after.game.buildings.find((b) => b.type === 'paddy')?.level,
  cityBefore: before.game.cityLevel,
  cityAfter: after.game.cityLevel,
  roadsBefore: before.game.roads.length,
  roadsAfter: after.game.roads.length,
};
log('save/load', JSON.stringify(results.save));

// Frame rate sample over 3 seconds of real rendering.
results.fps = await page.evaluate(
  () =>
    new Promise((resolve) => {
      let frames = 0;
      const start = performance.now();
      const tick = () => {
        frames += 1;
        if (performance.now() - start < 3000) requestAnimationFrame(tick);
        else resolve(Math.round((frames / (performance.now() - start)) * 1000));
      };
      requestAnimationFrame(tick);
    }),
);
log('fps sample', results.fps);

// Mobile landscape layout.
await page.setViewportSize({ width: 900, height: 600 });
await page.waitForTimeout(800);
await shot('10-mobile-landscape');
await page.setViewportSize({ width: 1440, height: 900 });

results.final = {
  cityLevel: (await state()).game.cityLevel,
  population: Math.round((await state()).game.population),
  resources: (await state()).game.resources,
  buildings: (await state()).game.buildings.map((b) => `${b.type}:${b.level}`),
  tutorialStep: (await state()).game.tutorial.step,
};
log('final', JSON.stringify(results.final));

console.log('\nERRORS', JSON.stringify(results.errors));
console.log('WARNINGS', JSON.stringify(results.warnings));
await browser.close();
process.exit(results.errors.length ? 2 : 0);
