import { test, expect } from '@playwright/test';

test.use({ channel: 'chrome' });

test('services are compact, emphasize inputs, and animate with motion preference respected', async ({ page }) => {
  await page.setViewportSize({ width: 1538, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('http://127.0.0.1:3000/');
  const section = page.locator('#services');
  await section.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1100);
  const introStyle = await section.locator('.services-intro').evaluate(e => ({ background: getComputedStyle(e).backgroundColor, border: getComputedStyle(e).borderTopWidth }));
  expect(introStyle).toEqual({ background: 'rgba(0, 0, 0, 0)', border: '0px' });
  expect((await section.locator('.services-layout').boundingBox())!.height).toBeLessThanOrEqual(440);
  await expect(section.locator('.service-workflow strong').first()).toHaveText('You send the raw video.');
  await expect(section.locator('.service-workflow strong').last()).toHaveText('You send the script.');
  expect(await section.locator('.service-card-title').first().evaluate(e => Number(getComputedStyle(e).fontWeight))).toBeGreaterThanOrEqual(700);
  const wrappers = section.locator('.services-bento > div');
  expect(await wrappers.last().evaluate(e => parseFloat(getComputedStyle(e).animationDelay))).toBeGreaterThan(await wrappers.first().evaluate(e => parseFloat(getComputedStyle(e).animationDelay)));
  const card = section.locator('.service-card').first();
  const transform = () => card.evaluate(e => getComputedStyle(e).transform);
  await expect.poll(transform).toBe('none');
  await card.hover();
  await expect.poll(transform).toBe('matrix(1, 0, 0, 1, 0, -4)');
  await page.mouse.move(0, 0);
  await expect.poll(transform).toBe('none');
  await card.hover();
  const icon = card.locator('svg');
  expect(await icon.evaluate(e => getComputedStyle(e).animationName)).not.toBe('none');
  const moving = await icon.evaluate(e => e.getAnimations().some(a => a.playState === 'running'));
  expect(moving).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(transform).toBe('none');
  await expect.poll(() => icon.evaluate(e => getComputedStyle(e).animationName)).toBe('none');
  await expect.poll(() => wrappers.first().evaluate(e => getComputedStyle(e).animationName)).toBe('none');
  await section.screenshot({ path: '.verification/services-compact-desktop.png' });
});
