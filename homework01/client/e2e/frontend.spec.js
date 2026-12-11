import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';

test.beforeAll(async ({ browser }) => {
  await mkdir('.cache/screenshots', { recursive: true });
  // Record a silent, explicitly synthetic moving canvas to exercise the actual media engine.
  const page = await browser.newPage();
  await page.bringToFront();
  const data = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 480; canvas.height = 720;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const stream = canvas.captureStream(0);
    const track = stream.getVideoTracks()[0];
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
    const chunks = [];
    recorder.ondataavailable = event => chunks.push(event.data);
    const started = new Promise(resolve => { recorder.onstart = resolve; });
    const done = new Promise(resolve => { recorder.onstop = resolve; });
    let frame = 0;
    const draw = () => {
      ctx.fillStyle = '#142c32'; ctx.fillRect(0, 0, 480, 720);
      ctx.strokeStyle = '#ffbe8a'; ctx.lineWidth = 2;
      ctx.strokeRect(40 + frame % 25, 100, 360, 300);
      ctx.fillStyle = '#fff'; ctx.font = '20px sans-serif';
      ctx.fillText('SYNTHETIC TEST VIDEO', 90, 240);
      ctx.fillText('Not player footage', 140, 280);
      ctx.fillText('Frame ' + frame++, 180, 320);
    };
    draw(); recorder.start(); track.requestFrame(); await started;
    for (let index = 0; index < 24; index++) {
      draw(); track.requestFrame();
      await new Promise(resolve => setTimeout(resolve, 85));
    }
    recorder.stop(); await done;
    stream.getTracks().forEach(track => track.stop());
    canvas.remove();
    return Array.from(new Uint8Array(await new Blob(chunks, { type: 'video/webm' }).arrayBuffer()));
  });
  expect(data.length, 'Synthetic video must contain recorded frames, not only a WebM header').toBeGreaterThan(1024);
  await writeFile('.cache/synthetic.webm', Buffer.from(data));
  await page.close();
});

test('dashboard, pure filters/pagination, theme, keyboard and screenshots', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('8 records found')).toBeVisible();
  await expect(page.locator('.evidence-card')).toHaveCount(6);
  const navigation = await page.evaluate(() => {
    const entry = performance.getEntriesByType('navigation')[0];
    return { domContentLoadedMs: entry.domContentLoadedEventEnd, viewport: { width: innerWidth, height: innerHeight },
      browser: navigator.userAgent, mode: 'Vite development server; local real Express/MongoDB test harness' };
  });
  await writeFile('.cache/navigation-metrics.json', JSON.stringify(navigation, null, 2));
  await page.screenshot({ path: '.cache/screenshots/dashboard-dark.png', fullPage: true });
  await page.getByRole('button', { name: 'Next →' }).click();
  await expect(page.locator('.evidence-card')).toHaveCount(2);
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.getByLabel('Player', { exact: true }).selectOption('Himass');
  await expect(page.getByText('4 records found')).toBeVisible();
  await expect(page.getByText('Page 1 of 1')).toBeVisible();
  await page.getByLabel('Tournament stage').selectOption('simulated-stage-b');
  await expect(page.getByText('2 records found')).toBeVisible();
  await page.getByRole('button', { name: 'Light theme' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.screenshot({ path: '.cache/screenshots/dashboard-light-filtered.png', fullPage: true });
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('real API endorsement success, duplicate 409 and server-error counters', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('.evidence-card').first();
  await expect(card).toBeVisible();
  const counter = card.locator('.counter');
  const original = Number(await counter.textContent());
  const button = card.getByRole('button', { name: /Endorse evidence:/ });
  const success = page.waitForResponse(response => response.url().endsWith('/endorse') && response.status() === 200);
  await button.click(); await success;
  await expect(card.getByText('Endorsement recorded.')).toBeVisible();
  await expect(counter).toHaveText(String(original + 1));
  await page.screenshot({ path: '.cache/screenshots/endorsement-success.png', fullPage: true });
  const conflict = page.waitForResponse(response => response.url().endsWith('/endorse') && response.status() === 409);
  await button.click(); await conflict;
  await expect(card.getByText('Your endorsement is already recorded.')).toBeVisible();
  await expect(counter).toHaveText(String(original + 1));
  await page.screenshot({ path: '.cache/screenshots/endorsement-conflict.png', fullPage: true });
  // The error is intentionally injected here; success/409 above used the actual database API.
  await page.route('**/api/v2/reels/*/endorse', route => route.fulfill({
    status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Simulated service outage' })
  }));
  await button.click();
  await expect(card.getByText('Simulated service outage')).toBeVisible();
  await expect(counter).toHaveText(String(original + 1));
});

test('real video autoplay/pause, mute, threshold scrolling and observer cleanup', async ({ page }) => {
  await page.addInitScript(() => {
    window.__playErrors = [];
    const nativePlay = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...args) {
      return nativePlay.apply(this, args).catch(error => {
        window.__playErrors.push({ name: error.name, message: error.message });
        throw error;
      });
    };
    const Native = window.IntersectionObserver;
    window.__observers = new Set();
    window.IntersectionObserver = class extends Native {
      constructor(...args) { super(...args); window.__observers.add(this); }
      disconnect() { window.__observers.delete(this); return super.disconnect(); }
    };
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Vertical reels' }).click();
  const feed = page.getByRole('region', { name: 'Scrollable vertical evidence reels' });
  await feed.evaluate(element => element.scrollIntoView({ block: 'start' }));
  const videos = feed.locator('video');
  await expect(videos).toHaveCount(2);
  const mediaIndex = await feed.locator('.reel-card').evaluateAll(cards => cards.findIndex(card => card.querySelector('video')));
  await feed.evaluate((element, index) => { element.scrollTop = element.clientHeight * index; }, mediaIndex);
  try { await expect.poll(() => videos.nth(0).evaluate(video => {
    const box = video.closest('article').getBoundingClientRect();
    return { paused: video.paused, muted: video.muted, readyState: video.readyState,
      error: video.error?.message ?? null, top: box.top, height: box.height,
      visibility: document.visibilityState,
      feedback: video.closest('article').querySelector('.media-feedback').textContent };
  })).toMatchObject({ paused: false }); } catch (error) {
    console.log('Video failure diagnostic:', await videos.nth(0).evaluate(video => ({
      paused: video.paused, muted: video.muted, readyState: video.readyState,
      error: video.error?.message, failures: window.__playErrors, src: video.currentSrc,
      visibility: document.visibilityState
    })));
    throw error;
  }
  await expect(videos.nth(0)).toHaveJSProperty('muted', true);
  await page.screenshot({ path: '.cache/screenshots/vertical-reels.png' });
  // Disable snapping only for this boundary probe so the browser does not snap back to 0.
  await feed.evaluate((element, index) => { element.style.scrollSnapType = 'none'; element.scrollTop = element.clientHeight * (index + 0.4); }, mediaIndex);
  await expect(videos.nth(0)).toHaveJSProperty('paused', true);
  await feed.evaluate((element, index) => { element.scrollTop = element.clientHeight * (index + 1); }, mediaIndex);
  await feed.evaluate(element => { element.style.scrollSnapType = ''; });
  await expect(videos.nth(1)).toHaveJSProperty('paused', false);
  await expect(videos.nth(0)).toHaveJSProperty('paused', true);
  const second = feed.locator('.reel-card').nth(mediaIndex + 1);
  await second.getByRole('button', { name: /Pause video:/ }).click();
  await expect(videos.nth(1)).toHaveJSProperty('paused', true);
  await second.getByRole('button', { name: /Play video:/ }).click();
  await expect(videos.nth(1)).toHaveJSProperty('paused', false);
  await second.getByRole('button', { name: /Mute video:/ }).click();
  await expect(videos.nth(1)).toHaveJSProperty('muted', false);
  expect(await page.evaluate(() => window.__observers.size)).toBe(2);
  // Keep a reference to the actual playing node to check cleanup after unmount.
  await videos.nth(1).evaluate(video => { window.__lastVideo = video; });
  await page.getByRole('button', { name: 'Evidence', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__observers.size)).toBe(0);
  expect(await page.evaluate(() => window.__lastVideo.paused)).toBe(true);
});

test('reduced motion disables autoplay and marquee; missing footage remains explicit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByText('8 records found')).toBeVisible();
  expect(await page.locator('.marquee-track').evaluate(element => getComputedStyle(element).animationName)).toBe('none');
  await page.getByRole('button', { name: 'Vertical reels' }).click();
  const feed = page.locator('.reels-feed');
  await feed.evaluate(element => element.scrollIntoView({ block: 'start' }));
  const mediaIndex = await feed.locator('.reel-card').evaluateAll(cards => cards.findIndex(card => card.querySelector('video')));
  await feed.evaluate((element, index) => { element.scrollTop = element.clientHeight * index; }, mediaIndex);
  await expect(feed.locator('video').first()).toHaveJSProperty('paused', true);
  await expect(feed.getByText('Footage not supplied')).toHaveCount(6);
});

test('mobile layout, targets, and automated accessibility in both themes and reels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByText('8 records found')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  let scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(scan.violations).toEqual([]);
  const targets = await page.locator('button, select').evaluateAll(elements => elements.filter(element => !element.disabled).map(element => {
    const box = element.getBoundingClientRect(); return { width: box.width, height: box.height };
  }));
  expect(targets.every(box => box.width >= 44 && box.height >= 44)).toBe(true);
  await page.screenshot({ path: '.cache/screenshots/mobile-dashboard.png', fullPage: true });
  await page.getByRole('button', { name: 'Light theme' }).click();
  scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(scan.violations).toEqual([]);
  await page.getByRole('button', { name: 'Vertical reels' }).click();
  await page.locator('.reels-feed').evaluate(element => element.scrollIntoView({ block: 'start' }));
  scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(scan.violations).toEqual([]);
  await page.screenshot({ path: '.cache/screenshots/mobile-reels.png' });
});

test('load failure and empty filtered archive are accessible', async ({ page }) => {
  await page.route('**/api/v2/reels?*', route => route.fulfill({
    status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Simulated read failure' })
  }));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Archive unavailable');
  await page.unroute('**/api/v2/reels?*');
  await page.getByRole('button', { name: 'Refresh archive' }).click();
  await expect(page.getByText('8 records found')).toBeVisible();
  // A controlled empty read tests the state without altering source data.
  await page.route('**/api/v2/reels?*', route => route.fulfill({
    status: 200, contentType: 'application/json', body: JSON.stringify({ items: [], totalPages: 0 })
  }));
  await page.getByRole('button', { name: 'Refresh archive' }).click();
  await expect(page.getByText('No matching evidence')).toBeVisible();
});
