import { test, expect } from '@playwright/test';

test.use({ channel: 'chrome' });

test('homepage uses the actual TiltedCard with a floating layer, spring tilt, glare and shadow', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('http://127.0.0.1:3000/');
  const card = page.locator('.hero-portrait .tilted-card');
  await expect(card).toHaveCount(1);
  await expect(page.locator('.portrait-card-motion, .portrait-card-inner, .portrait-glare')).toHaveCount(0);
  await expect(card.locator('.tilted-card__layer')).toHaveCount(1);
  const box = (await card.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(420);
  await page.waitForTimeout(1800);
  await page.mouse.move(box.x + box.width * .85, box.y + box.height * .3);
  await expect.poll(() => card.locator('.tilted-card__body').evaluate(e => parseFloat(getComputedStyle(e).getPropertyValue('--tc-glare')))).toBeGreaterThan(.1);
  await expect.poll(() => card.locator('.tilted-card__shadow').evaluate(e => Number(getComputedStyle(e).opacity))).toBeGreaterThan(0);
  await expect.poll(() => card.locator('.tilted-card__layer').evaluate(e => getComputedStyle(e).transform)).not.toBe('matrix(1, 0, 0, 1, 0, 0)');
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await card.focus();
  await page.keyboard.press('Enter');
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Space');
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => card.locator('.tilted-card__body').evaluate(e => getComputedStyle(e).getPropertyValue('--tc-glare'))).toBe('0.000');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.waitForTimeout(200);
  await page.locator('.hero-content').screenshot({ path: '.verification/portrait-react-bits-desktop.png' });
});

test('TiltedCard supports static narrow layout and keeps both bio faces accessible correctly', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://127.0.0.1:3000/');
  const card = page.locator('.hero-portrait .tilted-card');
  await card.scrollIntoViewIfNeeded();
  await card.click();
  await expect(card.locator('.tilted-card__front')).toHaveAttribute('aria-hidden', 'true');
  await expect(card.locator('.tilted-card__back')).toHaveAttribute('aria-hidden', 'false');
  await card.click();
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
