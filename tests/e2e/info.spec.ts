import { expect, test, type Page } from '@playwright/test';
import { frames, shot, state } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
});
test.afterEach(() => expect(errors).toEqual([]));

const box = (page: Page) => page.locator('#info');
const mode = (page: Page) => expect.poll(async () => (await state(page)).mode);
async function open(page: Page, address: string): Promise<void> {
  await page.goto(address);
  await expect(page.locator('body')).toHaveClass(/loaded/);
  await frames(page);
}
/** The middle of an element. The panels of the players cannot be hovered the usual way, the mouse goes through them. */
async function pointAt(page: Page, what: string): Promise<void> {
  const r = (await page.locator(what).first().boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 3 });
}
/** Inside of the window and not on top of what it explains */
async function wellPlaced(page: Page, what: string): Promise<void> {
  const b = (await box(page).boundingBox())!, a = (await page.locator(what).first().boundingBox())!, view = page.viewportSize()!;
  expect(b.x >= 0 && b.y >= 0 && b.x + b.width <= view.width && b.y + b.height <= view.height).toBe(true);
  expect(b.x >= a.x + a.width || b.x + b.width <= a.x || b.y >= a.y + a.height || b.y + b.height <= a.y).toBe(true);
}

test('title screen: abilities and characters are explained, and the box goes when its element does', async ({ page }) => {
  await open(page, '/?seed=5');
  await page.keyboard.press('Space', { delay: 60 });
  for (const size of [{ width: 1920, height: 1080 }, { width: 1280, height: 640 }]) {
    await page.setViewportSize(size);
    await frames(page);
    await pointAt(page, '#slots [data-info^="ability:grenade"]');
    await expect(box(page)).toContainText('hold the key to throw further');
    await expect(box(page)).toContainText('Cooldown');
    await wellPlaced(page, '#slots [data-info^="ability:grenade"]');
    await page.mouse.move(5, 5);
    await expect(box(page)).toBeHidden();
  }
  await pointAt(page, '#slots strong');
  await expect(box(page)).toContainText('Can carry');
  // Another character by key: the mouse lies still, the text follows
  await page.keyboard.press('KeyD', { delay: 60 });
  await expect(box(page)).toContainText('Dodges some hits');
});

test('in a wave it takes a moment longer, never with a mouse button held, and clicks reach the field', async ({ page }) => {
  await open(page, '/?seed=5');
  await page.locator('#titleList [data-i="0"]').click();
  await page.locator('#setupList [data-i="0"]').click();
  await mode(page).toBe('game');
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.god = true; });
  const cell = '#players [data-info^="weapon:pistol"]';
  await page.mouse.move(960, 400);
  // Measured in the page, so that a slow machine does not matter
  await page.evaluate(() => {
    const w = window as any, info = document.getElementById('info')!;
    addEventListener('mousemove', () => { w.movedAt = performance.now(); }, { once: true });
    new MutationObserver(() => { if (!info.hidden) w.waited = performance.now() - w.movedAt; }).observe(info, { attributes: true });
  });
  await pointAt(page, cell);
  await expect(box(page)).toContainText('Reliable and precise.');
  await expect(box(page)).toContainText('Range');
  expect(await page.evaluate(() => (window as any).waited)).toBeGreaterThan(280);
  await wellPlaced(page, cell);
  await shot(page, 'info-game');
  await page.mouse.down();
  await expect(box(page)).toBeHidden();
  await expect.poll(async () => (await state(page)).bullets).toBeGreaterThan(0);
  await page.mouse.move(960, 400);
  await pointAt(page, cell);
  await page.waitForTimeout(1000);
  await expect(box(page)).toBeHidden();
  await page.mouse.up();
});

test('shop: items, stats and own abilities, and the box survives a rebuilt column', async ({ page }) => {
  await open(page, '/?seed=5');
  await page.locator('#titleList [data-i="0"]').click();
  await page.locator('#setupList [data-i="0"]').click();
  await mode(page).toBe('game');
  await page.evaluate(() => {
    const s = (window as any).__ROTBOX__.sim, p = s.players[0];
    p.items = { clover: 2 };
    p.stats.luck = 24;
    s.openShop();
  });
  await mode(page).toBe('shop');
  await pointAt(page, '.load [data-info^="ability:dash"]');
  await expect(box(page)).toContainText('Level 1 of 5');
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.players[0].money = 77; });
  await expect(page.locator('#shopCols header strong')).toContainText('77');
  await frames(page);
  await expect(box(page)).toBeVisible();
  await page.keyboard.press('Tab', { delay: 60 });
  await expect(box(page)).not.toContainText('Level 1 of 5');
  await pointAt(page, '.items [data-info^="item:clover"]');
  await expect(box(page)).toContainText('The shop has rare things more often.');
  await pointAt(page, '.line [data-info^="stat:luck"]');
  await expect(box(page)).toContainText('Clover ×2');
});

test('shop: every spot of an offer opens the box, also with a mouse that keeps moving, and the next one follows at once', async ({ page }) => {
  await open(page, '/?seed=5');
  await page.locator('#titleList [data-i="0"]').click();
  await page.locator('#setupList [data-i="0"]').click();
  await mode(page).toBe('game');
  await page.evaluate(() => (window as any).__ROTBOX__.sim.openShop());
  await mode(page).toBe('shop');
  const offers = page.locator('.row[data-info]');
  await expect(offers.first()).toBeVisible();
  const r = (await offers.first().boundingBox())!;
  for (let k = 0; k <= 30; k++) {
    await page.mouse.move(r.x + 20 + (k * (r.width - 40)) / 30, r.y + r.height / 2 + (k % 3) * 2);
    await page.waitForTimeout(16);
  }
  await expect(box(page)).toBeVisible();
  const first = await box(page).textContent();
  const next = (await offers.nth(1).boundingBox())!;
  await page.mouse.move(next.x + next.width / 2, next.y + next.height / 2, { steps: 6 });
  await expect(box(page)).toBeVisible();
  await expect(box(page)).not.toHaveText(first!);
});

test('online lobby: the cards of others too, and their names stay text', async ({ browser }) => {
  const [a, b] = await Promise.all([0, 1].map(async () => (await browser.newContext()).newPage())) as [Page, Page];
  await open(a, '/');
  await a.locator('#titleList [data-i="1"]').click();
  await mode(a).toBe('lobby');
  await open(b, `/#${(await state(a)).code}`);
  await b.keyboard.press('Space', { delay: 60 });
  await b.locator('#slots .name').fill('<img src=x>');
  await b.locator('#titleList [data-i="2"]').click();
  await mode(b).toBe('lobby');
  await expect(a.locator('#lobbySeats .on')).toHaveCount(2);
  await pointAt(a, '#lobbySeats .on:nth-child(2) [data-info^="ability"]');
  await expect(box(a)).toContainText('Cooldown');
  expect(await a.locator('#info img[src="x"], #lobbySeats img[src="x"]').count()).toBe(0);
  await Promise.all([a.context().close(), b.context().close()]);
});
