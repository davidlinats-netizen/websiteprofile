import { test, expect } from '@playwright/test';

test.use({ channel: 'chrome' });

test('card back waits for the flip, then draws the signature instead of repeating the bio', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('http://127.0.0.1:3000/');
  const card = page.locator('.hero-portrait .tilted-card');
  const signature = card.locator('.about-signature');
  await card.scrollIntoViewIfNeeded();
  await expect(signature).toHaveCount(0);
  await page.waitForTimeout(1800);
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(card.locator('.portrait-bio-content')).toContainText('A little curiosity. A lot of fine-tuning.');
  await expect(card.locator('.portrait-bio-content')).not.toContainText('AI-powered video ads');
  await page.waitForTimeout(150);
  await expect(signature).toHaveCount(0);
  await expect(signature).toHaveAttribute('data-phase', 'running', { timeout: 6000 });
  const nib = signature.locator('.signature-nib');
  await expect(nib).toBeVisible();
  const position = await nib.getAttribute('transform');
  await expect.poll(() => nib.getAttribute('transform')).not.toBe(position);
  await page.waitForTimeout(180);
  const stroke = signature.locator('.signature-trace').first();
  const a = await stroke.evaluate(e => Number((e as SVGPathElement).style.strokeDashoffset));
  await page.waitForTimeout(100);
  const b = await stroke.evaluate(e => Number((e as SVGPathElement).style.strokeDashoffset));
  expect(b).toBeLessThan(a);
  await expect(signature).toHaveAttribute('data-phase', 'complete', { timeout: 3500 });
  await expect(nib).toHaveCount(0);
  await expect(signature.locator('image')).toHaveCount(0);
  await expect(stroke).toBeVisible();
  await expect(stroke).toHaveCSS('stroke-dasharray', 'none');
  await card.screenshot({ path: '.verification/portrait-signature-back.png' });
  await page.keyboard.press('Escape');
  await expect(signature).toHaveCount(1);
  await expect(signature).toHaveAttribute('data-phase', 'complete');
});

test('card signature is static and fits on narrow screens with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://127.0.0.1:3000/');
  const card = page.locator('.hero-portrait .tilted-card');
  await card.scrollIntoViewIfNeeded();
  await card.click();
  const signature = card.locator('.about-signature');
  await expect(signature).toHaveAttribute('data-phase', 'complete');
  expect(await card.evaluate(e => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
