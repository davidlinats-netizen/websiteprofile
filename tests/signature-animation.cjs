const { chromium } = require('@playwright/test');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({ channel: 'msedge', headless: true });
 try {
  for (const [width, theme] of [[1440, 'dark'], [390, 'dark'], [1440, 'light'], [390, 'light']]) {
   const page = await browser.newPage({ viewport: { width, height: 650 }, reducedMotion: 'no-preference' });
   await page.addInitScript(theme => localStorage.setItem('daviid-theme', theme), theme);
   await page.goto('http://127.0.0.1:3000/about', { waitUntil: 'networkidle' });
   const signature = page.getByRole('img', { name: 'David Linatoc signature', exact: true });
   await page.waitForFunction(() => document.querySelector('.about-signature')?.dataset.phase === 'waiting', null, { timeout: 4000 });
   await signature.scrollIntoViewIfNeeded();
   await page.waitForFunction(() => document.querySelector('.about-signature').dataset.phase === 'running');
   const nib = signature.locator('.signature-nib');
   await nib.waitFor({ state: 'visible', timeout: 2000 });
   const position = await nib.getAttribute('transform');
   await page.waitForFunction(start => {
     const nib = document.querySelector('.signature-nib');
     return nib?.hasAttribute('transform') && nib.getAttribute('transform') !== start;
   }, position, { timeout: 2000 });
   await page.waitForFunction(() => document.querySelector('.about-signature').dataset.phase === 'complete');
   assert.equal(await signature.locator('image').count(), 0, 'No replacement artwork');
   assert.equal(await nib.count(), 0, 'Nib removed');
   assert.ok(await signature.locator('.signature-trace').first().isVisible());
   const photo = await page.locator('.about-photo').boundingBox(), box = await signature.boundingBox();
   assert.ok(Math.abs(photo.x + photo.width / 2 - box.x - box.width / 2) < 1, 'Centered under photo');
   assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
   await page.evaluate(() => window.scrollTo(0,0));
   await signature.scrollIntoViewIfNeeded();
   assert.equal(await signature.getAttribute('data-phase'), 'complete', 'Does not replay on scrolling');
   await page.emulateMedia({ reducedMotion: 'reduce' });
   await page.reload({ waitUntil: 'networkidle' });
   await signature.scrollIntoViewIfNeeded();
   await page.waitForFunction(() => document.querySelector('.about-signature').dataset.phase === 'complete');
   assert.equal(await signature.locator('.signature-trace').first().evaluate(e => getComputedStyle(e).strokeDasharray), 'none');
   assert.equal(await nib.count(), 0);
   console.log(`PASS ${width} ${theme}: moving nib, keeps drawn strokes, centered, no replay, reduced-motion static`);
   await page.close();
  }
  const live = await browser.newPage({ viewport: { width: 390, height: 650 }, reducedMotion: 'no-preference' });
  await live.goto('http://127.0.0.1:3000/about', { waitUntil: 'networkidle' });
  await live.locator('.about-signature').scrollIntoViewIfNeeded();
  await live.waitForFunction(() => document.querySelector('.about-signature').dataset.phase === 'running');
  await live.emulateMedia({ reducedMotion: 'reduce' });
  await live.waitForFunction(() => document.querySelector('.about-signature').dataset.phase === 'complete');
  await live.emulateMedia({ reducedMotion: 'no-preference' });
  assert.equal(await live.locator('.signature-trace').first().evaluate(e => getComputedStyle(e).strokeDasharray), 'none');
  await live.waitForTimeout(200);
  assert.equal(await live.locator('.about-signature').getAttribute('data-phase'), 'complete');
  await live.locator('.site-header').getByRole('link', { name: 'DAVID home', exact: true }).click();
  await live.waitForURL('http://127.0.0.1:3000/');
  assert.equal(await live.locator('.about-signature').count(), 0);
  console.log('PASS: changing reduced motion mid-animation settles immediately; route unmount works');
  await live.close();
  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.goto('http://127.0.0.1:3000/about', { waitUntil: 'networkidle' });
  assert.equal(await plain.locator('.about-signature').getAttribute('data-phase'), 'static');
  assert.ok(await plain.locator('.signature-trace').first().isVisible());
  assert.equal(await plain.locator('.signature-trace').first().evaluate(e => getComputedStyle(e).strokeDasharray), 'none');
  console.log('PASS: no-JavaScript fallback shows complete strokes');
  await plain.close();
 } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exit(1); });
