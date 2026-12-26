import { test, expect } from '@playwright/test';
test.use({ channel: 'chrome', reducedMotion: 'reduce' });
test('About omits redundant return and sample links while retaining navigation', async ({ page }) => {
  await page.goto('http://127.0.0.1:3000/about');
  await expect(page.getByRole('link', { name: 'Back to portfolio', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Explore the video samples', exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'About Me', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
  await expect(page.locator('footer').getByRole('link', { name: 'DAVID home' })).toHaveAttribute('href', '/');
});
