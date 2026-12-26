import { test, expect } from '@playwright/test';

test.use({ channel: 'chrome' });

test('signature starts after flip settles, finishes cleanly and stays complete on reopening', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('http://127.0.0.1:3000/');
  const card = page.locator('.hero-portrait .tilted-card');
  const signature = card.locator('.about-signature');
  await expect(signature).toHaveCount(0);
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(signature).toHaveCount(0);
  await expect(signature).toHaveAttribute('data-phase', 'running', { timeout: 5000 });
  expect(await card.locator('.tilted-card__body').evaluate(e => e.style.transform)).toMatch(/rotateY\(180(?:\.0+)?deg\)/);
  await expect(card).toContainText('A little curiosity. A lot of fine-tuning.');
  await expect(card).not.toContainText('specializing in AI Ads');
  await expect(signature).toHaveAttribute('data-phase', 'complete', { timeout: 8000 });
  await expect(signature.locator('.signature-trace').first()).toHaveCSS('stroke-dasharray', 'none');
  await expect(signature.locator('.signature-nib')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(100);
  await card.screenshot({ path: '.verification/signature-card-back.png' });
  await page.keyboard.press('Escape');
  await expect(signature).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await card.click();
  await expect(signature).toHaveAttribute('data-phase', 'complete');
});

test('reduced motion shows full card signature without handwriting or overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://127.0.0.1:3000/');
  const card = page.locator('.hero-portrait .tilted-card');
  await card.click();
  await expect(card.locator('.about-signature')).toHaveAttribute('data-phase', 'complete');
  expect(await card.locator('.tilted-card__back').evaluate(e => e.scrollHeight <= e.clientHeight && e.scrollWidth <= e.clientWidth)).toBe(true);
});
