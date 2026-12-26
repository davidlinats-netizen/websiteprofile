import { test, expect } from '@playwright/test';

test.use({ channel: 'chrome' });
const text = 'I edit videos and create AI-powered ads for brands and creators.';

test('About headline springs in once and settles to readable original text', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('http://127.0.0.1:3000/about');
  const heading = page.getByRole('heading', { name: text, exact: true });
  await heading.scrollIntoViewIfNeeded();
  await expect(heading.locator('.about-intro-word')).toHaveCount(text.split(' ').length);
  await expect.poll(() => heading.evaluate(e => e.getAnimations({ subtree: true }).some(a => a.playState === 'running'))).toBe(true);
  await page.waitForTimeout(2200);
  const settled = await heading.evaluate(e => {
    const color = getComputedStyle(e).color;
    return [...e.querySelectorAll('.about-intro-word')].every(w => getComputedStyle(w).color === color && Number(getComputedStyle(w).opacity) === 1);
  });
  expect(settled).toBe(true);
  await page.locator('footer').scrollIntoViewIfNeeded();
  await heading.scrollIntoViewIfNeeded();
  expect(await heading.evaluate(e => e.getAnimations({ subtree: true }).some(a => a.playState === 'running'))).toBe(false);
  await heading.screenshot({ path: '.verification/about-intro-settled.png' });
});

test('switching to reduced motion during playback restores the full headline', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('http://127.0.0.1:3000/about');
  const heading = page.locator('.about-intro');
  await heading.scrollIntoViewIfNeeded();
  await expect.poll(() => heading.evaluate(e => e.getAnimations({ subtree: true }).some(a => a.playState === 'running'))).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => heading.evaluate(e => [...e.querySelectorAll('.about-intro-word')].every(w => getComputedStyle(w).opacity === '1' && getComputedStyle(w).transform === 'none'))).toBe(true);
});

test('About headline remains readable on narrow screens and with reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://127.0.0.1:3000/about');
  const heading = page.getByRole('heading', { name: text, exact: true });
  await heading.scrollIntoViewIfNeeded();
  await expect(heading).toHaveText(text);
  expect(await heading.evaluate(e => e.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
