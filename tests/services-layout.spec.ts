import { test, expect } from '@playwright/test';

test.use({ channel: 'chrome', reducedMotion: 'reduce' });

for (const width of [1701, 1280, 1024, 768, 390, 320]) {
  test(`services bento alignment at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('http://127.0.0.1:3000/');
    const section = page.locator('#services');
    await section.scrollIntoViewIfNeeded();
    await page.evaluate(() => document.fonts.ready);
    await expect(section.locator('.service-card')).toHaveCount(6);
    await expect(section.locator('.service-workflow')).toHaveCount(2);
    const layout = await section.evaluate(s => {
      const intro = s.querySelector('.services-intro')!;
      const grid = s.querySelector('.services-bento')!;
      return {
        intro: intro.getBoundingClientRect().toJSON(),
        grid: grid.getBoundingClientRect().toJSON(),
        cards: [...s.querySelectorAll('.service-card')].map(e => e.getBoundingClientRect().toJSON()),
        overflow: [...s.querySelectorAll('.service-card, .services-intro')].some(e => e.scrollWidth > e.clientWidth + 1),
        pageOverflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    expect(layout.overflow).toBe(false);
    expect(layout.pageOverflow).toBe(false);
    if (width >= 1024) {
      expect(Math.abs(layout.intro.top - layout.grid.top)).toBeLessThan(1);
      expect(Math.abs(layout.intro.bottom - layout.grid.bottom)).toBeLessThan(1);
      expect(layout.cards[0].width).toBeGreaterThan(layout.cards[1].width + 20);
      for (let i = 0; i < 6; i += 2) {
        expect(Math.abs(layout.cards[i].top - layout.cards[i + 1].top)).toBeLessThan(1);
        expect(Math.abs(layout.cards[i].bottom - layout.cards[i + 1].bottom)).toBeLessThan(1);
      }
    }
    if (width < 600) {
      for (let i = 1; i < 6; i++) expect(layout.cards[i].top).toBeGreaterThanOrEqual(layout.cards[i - 1].bottom);
    }
    if (width === 1701 || width === 390) await section.screenshot({ path: `.verification/services-bento-${width}.png` });
  });
}
