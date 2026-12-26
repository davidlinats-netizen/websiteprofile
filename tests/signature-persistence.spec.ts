import { test, expect } from '@playwright/test';

test.use({ channel: 'chrome' });

test('completed signature persists through closing and rapid reopening without restarting', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('http://127.0.0.1:3000/');
  const card = page.locator('.hero-portrait .tilted-card');
  await card.evaluate(el => {
    const observer = new MutationObserver(() => {
      const svg = el.querySelector<SVGSVGElement>('.about-signature');
      if (!svg) return;
      observer.disconnect();
      el.dataset.firstInk = svg.dataset.phase ?? 'unprepared';
    });
    observer.observe(el, { childList: true, subtree: true });
  });
  await card.click();
  await expect(card).toHaveAttribute('data-first-ink', 'running');
  const signature = card.locator('.about-signature');
  await expect(signature).toHaveAttribute('data-phase', 'complete', { timeout: 12000 });
  await signature.evaluate(e => { e.setAttribute('data-persistence-probe', 'original'); });
  await page.keyboard.press('Escape');
  await expect(card).toHaveAttribute('aria-pressed', 'false');
  await expect(signature).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(card).toHaveAttribute('aria-pressed', 'true');
  await expect(signature).toHaveAttribute('data-persistence-probe', 'original');
  await expect(signature).toHaveAttribute('data-phase', 'complete');
  await expect(signature.locator('.signature-trace').first()).toHaveCSS('stroke-dasharray', 'none');
  await page.waitForTimeout(2200);
  await expect(signature).toHaveAttribute('data-phase', 'complete');
  await page.mouse.move(10, 900);
  await page.setViewportSize({ width: 1440, height: 1100 });
  await card.screenshot({ path: '.verification/signature-persistent-reopened.png' });
});
