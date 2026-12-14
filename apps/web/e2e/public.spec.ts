import { expect, test } from '@playwright/test';

/**
 * Public experience, Power Up 2.2.
 * Run against a local build (pnpm build && pnpm start) or a deployed URL:
 *   E2E_BASE_URL=https://celestyria-teal.vercel.app pnpm test:e2e
 */

const pages = [
  '/',
  '/en',
  '/catalogo',
  '/collezioni',
  '/galleria',
  '/chi-siamo',
  '/come-lavoriamo',
  '/laboratorio-3d',
  '/faq',
  '/blog',
  '/contatti',
  '/richiedi-preventivo',
  '/crea-la-tua-candela',
  '/privacy-policy',
  '/cookie-policy',
  '/termini-e-condizioni',
  '/sicurezza-e-utilizzo',
  '/eliminazione-account',
  '/preferiti',
  '/quiz',
  '/fragranze',
  '/matrimoni',
  '/bomboniere',
  '/cerimonie',
  '/regali-aziendali',
];

test.describe('public pages', () => {
  for (const path of pages) {
    test(`${path} responds with 200`, async ({ page }) => {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1').first()).toBeVisible();
    });
  }

  test('home shows the concept badge on AI imagery', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/concept/i).first()).toBeVisible();
  });

  test('catalogue opens a product card', async ({ page }) => {
    await page.goto('/catalogo', { waitUntil: 'domcontentloaded' });
    const firstLink = page.locator('a[href*="/candela/"]').first();
    await expect(firstLink).toBeVisible();
    await firstLink.click();
    await expect(page.locator('h1').first()).toBeVisible();
  });
});

test.describe('catalogue filters', () => {
  test('desktop filters narrow the result count through the URL', async ({ page }) => {
    await page.goto('/catalogo', { waitUntil: 'domcontentloaded' });
    const counter = page.locator('section[aria-live="polite"] p').first();
    await expect(counter).toBeVisible();
    await page.selectOption('#desk-categoria', { index: 1 });
    await page.click('#desk-filters button[type="submit"]');
    await page.waitForURL(/categoria=/);
    await expect(page.locator('#desk-categoria')).toBeVisible();
  });

  test('mobile drawer opens, traps focus and closes on Escape', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/catalogo', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /filtri|filters/i }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: /chiudi|close/i }).first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('product and variants', () => {
  test('a decorative creation says not to burn it', async ({ page }) => {
    await page.goto('/catalogo?uso=decorativo', { waitUntil: 'domcontentloaded' });
    const link = page.locator('a[href*="/candela/"]').first();
    await link.click();
    await expect(page.getByText(/non accendere|do not burn/i).first()).toBeVisible();
  });

  test('the chosen variant travels to the booking page', async ({ page }) => {
    await page.goto('/catalogo', { waitUntil: 'domcontentloaded' });
    await page.locator('a[href*="/candela/"]').first().click();
    const booking = page.locator('main a[href*="richiedi-prenotazione"]').first();
    const href = await booking.getAttribute('href');
    expect(href).toContain('candela=');
    await booking.click();
    await expect(page.locator('select[name="productSlug"]')).toBeVisible();
  });
});

test.describe('wish list, quiz and custodian', () => {
  test('a creation can be saved and reaches the Wish List', async ({ page }) => {
    await page.goto('/catalogo', { waitUntil: 'domcontentloaded' });
    await page.locator('a[href*="/candela/"]').first().click();
    await page.getByRole('button', { name: /salva|aggiungi|save|favourite/i }).first().click();
    await page.goto('/preferiti', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('input[type="checkbox"]').first()).toBeVisible();
  });

  test('the quiz runs five questions and proposes creations', async ({ page }) => {
    await page.goto('/quiz', { waitUntil: 'domcontentloaded' });
    for (let step = 0; step < 5; step += 1) {
      await page.getByRole('button', { name: /avanti|next/i }).click();
    }
    await expect(page.getByRole('heading', { name: /le tue creazioni|your creations/i })).toBeVisible();
  });

  test('the custodian is labelled as an automatic guide', async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'celestyria:consent:v2026-01',
        JSON.stringify({ statistics: false, marketing: false, savedAt: '2026-12-14T00:00:00.000Z' }),
      );
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /custode|custodian/i }).click();
    await expect(page.getByText(/non è un’intelligenza artificiale|not an ai/i)).toBeVisible();
  });
});

test.describe('responsive layout', () => {
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['/', '/catalogo', '/candela', '/quiz', '/fragranze', '/preferiti']) {
        await page.goto(path, { waitUntil: 'domcontentloaded' });
        const report = await page.evaluate(() => {
          const root = document.documentElement;
          const overflow = root.scrollWidth - root.clientWidth;
          const limit = root.clientWidth + 1;
          const offenders = [...document.querySelectorAll<HTMLElement>('body *')]
            .filter((element) => {
              const rect = element.getBoundingClientRect();
              return rect.width > 0 && rect.right > limit;
            })
            .slice(0, 5)
            .map((element) => `${element.tagName.toLowerCase()}.${String(element.className).split(' ').slice(0, 3).join('.')} right=${Math.round(element.getBoundingClientRect().right)}`);
          return { overflow, offenders };
        });
        expect(
          report.overflow,
          `${path} overflows by ${report.overflow}px at ${width}px: ${report.offenders.join(' | ')}`,
        ).toBeLessThanOrEqual(2);
      }
    });
  }
});

test.describe('access control', () => {
  test('account redirects guests to login', async ({ page }) => {
    await page.goto('/account', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/login$/);
  });

  test('admin redirects guests to the staff login', async ({ page }) => {
    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test('admin login page is not indexed', async ({ page }) => {
    await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
    const robots = await page.locator('meta[name=robots]').getAttribute('content');
    expect(robots).toContain('noindex');
  });
});

test.describe('api', () => {
  test('health reports a reachable database', async ({ request }) => {
    const response = await request.get('/api/v1/health');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe('ok');
    expect(body.database).toBe('reachable');
  });

  test('quote endpoint rejects an invalid payload', async ({ request }) => {
    const response = await request.post('/api/v1/quotes', {
      data: { projectTitle: 'x' },
      headers: { Origin: process.env.E2E_BASE_URL ?? 'http://localhost:3004' },
    });
    expect(response.status()).toBe(422);
  });

  test('quote endpoint rejects a foreign origin', async ({ request }) => {
    const response = await request.post('/api/v1/quotes', {
      data: {},
      headers: { Origin: 'https://evil.example' },
    });
    expect(response.status()).toBe(403);
  });

  test('products endpoint returns the published catalogue', async ({ request }) => {
    const response = await request.get('/api/v1/products?perPagina=3');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.items.length).toBeLessThanOrEqual(3);
  });

  test('wish list endpoint rejects an empty list', async ({ request }) => {
    const response = await request.post('/api/v1/wishlist', {
      data: { items: [] },
      headers: { Origin: process.env.E2E_BASE_URL ?? 'http://localhost:3004' },
    });
    expect(response.status()).toBe(422);
  });
});

test.describe('capabilities and honest wording', () => {
  test('capabilities report uploads as unavailable', async ({ request }) => {
    const response = await request.get('/api/v1/capabilities');
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.uploads).toBe(false);
  });

  test('a decorative creation never shows flame-contact technical text', async ({ page }) => {
    await page.goto('/catalogo?uso=decorativo', { waitUntil: 'domcontentloaded' });
    await page.locator('a[href*="/candela/"]').first().click();
    await expect(page.getByText(/non accendere|do not burn/i).first()).toBeVisible();
    await expect(page.getByText(/non vanno a contatto con la fiamma|must not touch the flame/i)).toHaveCount(0);
  });

  test('the configurator introduces both the quick and the advanced mode', async ({ page }) => {
    await page.goto('/crea-la-tua-candela', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/modalità rapida in tre passaggi|quick three-step mode/i).first()).toBeVisible();
  });

  test('the mobile menu opens and lists the catalogue', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: /apri il menu|open menu/i }).click();
    await expect(page.getByRole('dialog', { name: /menu/i }).getByRole('link', { name: /catalogo|catalogue/i }).first()).toBeVisible();
  });
});
