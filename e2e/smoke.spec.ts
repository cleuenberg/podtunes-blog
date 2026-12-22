import { expect, test } from '@playwright/test';

test('home page lists articles and links back to the app', async ({ page }) => {
  const response = await page.goto('/blog/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/podtunes blog/);
  await expect(page.locator('header a[href="/"]').first()).toBeVisible();
  await expect(
    page.locator('link[rel="alternate"][type="application/rss+xml"]'),
  ).toHaveCount(1);
});

test('theme toggle switches to light and remembers it', async ({ page }) => {
  await page.goto('/blog/');
  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: /theme/i }).click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
});

test('every article in the archive opens', async ({ page, request }) => {
  await page.goto('/blog/archive/');
  const links = await page
    .locator('main a[href^="/blog/"]')
    .evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
  for (const href of links) {
    const response = await request.get(href!);
    expect(response.status(), href!).toBe(200);
  }
});

test('feeds, sitemap and Open Graph picture are served', async ({
  request,
}) => {
  for (const [path, type] of [
    ['/blog/rss.xml', 'xml'],
    ['/blog/sitemap-index.xml', 'xml'],
    ['/blog/og/default.png', 'image/png'],
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()['content-type'], path).toContain(type);
  }
});

test('unknown pages get the 404 page', async ({ page }) => {
  const response = await page.goto('/blog/does-not-exist/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('no request leaves the site before the user acts', async ({ page }) => {
  const external: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith('http://localhost:4400/')) external.push(r.url());
  });
  await page.goto('/blog/');
  await page.goto('/blog/archive/');
  expect(external).toEqual([]);
});
