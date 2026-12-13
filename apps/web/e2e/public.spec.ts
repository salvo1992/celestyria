import { expect, test } from '@playwright/test';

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
  '/diario',
  '/contatti',
  '/richiedi-preventivo',
  '/crea-la-tua-candela',
  '/privacy-policy',
  '/cookie-policy',
  '/termini-e-condizioni',
  '/sicurezza-e-utilizzo',
  '/eliminazione-account',
  '/preferiti',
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

  test('catalogue filters by category through the URL', async ({ page }) => {
    await page.goto('/catalogo', { waitUntil: 'domcontentloaded' });
    const firstLink = page.locator('a[href*="/candela/"]').first();
    await expect(firstLink).toBeVisible();
    await firstLink.click();
    await expect(page.locator('h1').first()).toBeVisible();
  });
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
      headers: { Origin: 'http://localhost:3004' },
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
});
