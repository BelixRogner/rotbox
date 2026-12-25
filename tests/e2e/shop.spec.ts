import { expect, test, type Page } from '@playwright/test';
import { waveCount } from '../../src/sim/content';
import { fakePads, frames, press, shot, state, stick } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await fakePads(page);
  await page.goto('/?seed=5');
  await expect(page.locator('body')).toHaveClass(/loaded/);
});
test.afterEach(() => expect(errors).toEqual([]));

const mode = (page: Page) => expect.poll(async () => (await state(page)).mode);
const tap = async (page: Page, key: string) => { await page.keyboard.press(key, { delay: 60 }); await frames(page); };
const push = async (page: Page, pad: number, x: number, y: number) => { await stick(page, pad, x, y); await frames(page); await stick(page, pad, 0, 0); await frames(page); };

/** Medkit, armor, a new weapon, a second item, an ability. Then the shop after a wave with some numbers. */
async function openShop(page: Page): Promise<void> {
  await page.evaluate(() => {
    const s = (window as any).__ROTBOX__.sim;
    s.players.forEach((p: any) => {
      p.stats.regen = 0.4;
      p.items = { plaster: 1, clover: 2 };
      Object.assign(p.round, { time: 62, alive: 58, taken: 34, hurt: 5, crits: 12, biggest: 44, lifesteal: 7, regen: 21 });
      p.round.by = {
        pistol: { damage: 600, kills: 21, uses: 142, tries: 142, hits: 87 }, bat: { damage: 300, kills: 9, uses: 30, tries: 30, hits: 24 },
        grenade: { damage: 100, kills: 3, uses: 4, tries: 0, hits: 0 }, dash: { damage: 0, kills: 0, uses: 9, tries: 0, hits: 0 },
      };
    });
    s.openShop();
    s.players.forEach((p: any) => {
      p.money = 500;
      p.offers = [
        { kind: 'medkit', price: 9, sold: false }, { kind: 'item', id: 'vest', rarity: 1, price: 30, sold: false }, { kind: 'weapon', id: 'katana', rarity: 3, price: 90, sold: false },
        { kind: 'item', id: 'energy', rarity: 2, price: 50, sold: false }, { kind: 'ability', id: p.abilities[0].id, rarity: 0, price: 48, sold: false },
      ];
    });
  });
  await mode(page).toBe('shop');
  await frames(page);
}
async function startWithKeyboard(page: Page): Promise<void> {
  await tap(page, 'Space');
  await tap(page, 'Enter');
  await mode(page).toBe('game');
}
const current = (page: Page) => page.locator('#shopCols .cur');

test('Enter buys, right goes from reroll to ready', async ({ page }) => {
  await startWithKeyboard(page);
  await openShop(page);
  await expect(current(page)).toHaveAttribute('data-row', '1');
  await expect(page.locator('.change')).toContainText('0 → 4');
  await expect(page.locator('.change')).toContainText('Hits do 21% less damage');
  await shot(page, 'shop-offers');
  await tap(page, 'Enter');
  const s = await state(page);
  expect([s.phase, s.players[0].money, s.players[0].ready]).toEqual(['shop', 470, false]);

  for (let i = 0; i < 4; i++) await tap(page, 'KeyS');
  await expect(current(page)).toHaveAttribute('data-row', '5');
  await expect(current(page)).toContainText('Reroll');
  await tap(page, 'KeyD');
  await expect(current(page)).toHaveText('Ready');
  await tap(page, 'ArrowLeft');
  await expect(current(page)).toContainText('Reroll');
  await tap(page, 'ArrowRight');
  await tap(page, 'KeyW');
  await expect(current(page)).toHaveAttribute('data-row', '4');
  await tap(page, 'KeyS'); await tap(page, 'KeyD');
  await tap(page, 'Enter');
  await expect.poll(async () => (await state(page)).wave).toBe(2);
});

test('whoever still holds the trigger when the shop opens buys nothing', async ({ page }) => {
  await startWithKeyboard(page);
  await page.keyboard.down('Space');
  await frames(page);
  await openShop(page);
  await frames(page, 10);
  await page.keyboard.up('Space');
  expect((await state(page)).players[0].money).toBe(500);
});

test('left and right choose the slot of a new weapon, Enter buys into it', async ({ page }) => {
  await startWithKeyboard(page);
  await openShop(page);
  await tap(page, 'KeyS');
  const slot = page.locator('[data-row="2"] [data-slot].on');
  await expect(slot).toContainText('replaces Pistol');
  await tap(page, 'KeyD');
  await expect(slot).toContainText('replaces Baseball Bat');
  await expect(page.locator('.change')).toContainText('(Baseball Bat)');
  await shot(page, 'shop-slot');
  await tap(page, 'Enter');
  expect((await state(page)).players[0].weapons.map((w: any) => w.id)).toEqual(['pistol', 'katana']);
});

test('Tab turns the pages: own stats and the last round', async ({ page }) => {
  await startWithKeyboard(page);
  await openShop(page);
  await tap(page, 'Tab');
  await expect(page.locator('nav .on')).toHaveText('My stats');
  await expect(page.locator('.page')).toContainText('You get 12% more coins.');
  await expect(page.locator('.page')).toContainText('You heal 24 health per minute.');
  await shot(page, 'shop-stats');
  await tap(page, 'Tab');
  await expect(page.locator('nav .on')).toHaveText('Last round');
  const lines = page.locator('.line:has(.share)');
  await expect(lines).toHaveCount(3);
  await expect(lines.nth(0)).toContainText('Pistol');
  await expect(lines.nth(0)).toContainText('60%');
  await expect(lines.nth(0)).toContainText('21 kills · 142 shots · 61% hit');
  await expect(lines.nth(2)).toContainText('used 4×');
  await expect(page.locator('.page')).toContainText('34 (5 hits)');
  await shot(page, 'shop-round');
  await tap(page, 'KeyD');
  await expect(page.locator('.scope .on')).toContainText('Whole run');
  // Reroll and ready are below every page
  await tap(page, 'KeyW'); await tap(page, 'KeyA');
  await expect(current(page)).toContainText('Reroll');
  await tap(page, 'Tab');
  await expect(page.locator('nav .on')).toHaveText('Offers');

  await page.getByText('Last round').click();
  await expect(page.locator('.scope .on')).toContainText('Whole run');
  await page.locator('[data-scope="wave"]').click();
  await expect(page.locator('.scope .on')).toContainText('Wave 1');
});

test('pointing at an offer shows what it changes without buying it', async ({ page }) => {
  await page.locator('#titleList [data-i="0"]').click();
  await mode(page).toBe('game');
  await openShop(page);
  await page.locator('[data-row="3"]').hover();
  await expect(page.locator('.change')).toContainText('Your weapons attack 18% faster.');
  await page.locator('[data-slot="1"]').hover();
  await expect(page.locator('.change')).toContainText('(Baseball Bat)');
  expect((await state(page)).players[0].money).toBe(500);
});

test('controllers and the keyboard turn pages for themselves, also while waiting', async ({ page }) => {
  await page.evaluate(() => { (window as any).padCount = 1; });
  await press(page, 0, 0);
  await tap(page, 'Space');
  await expect(page.locator('#slots .slot.on')).toHaveCount(2);
  await press(page, 0, 9);
  await mode(page).toBe('game');
  await openShop(page);
  const on = (i: number) => page.locator('.col').nth(i).locator('nav .on');
  await expect(page.locator('.col').nth(0).locator('nav kbd')).toHaveText(['LB', 'RB']);
  await expect(page.locator('.col').nth(1).locator('nav kbd')).toHaveText('Tab');
  await press(page, 0, 8);
  await expect(on(0)).toHaveText('My stats');
  await expect(on(1)).toHaveText('Offers');
  await tap(page, 'Tab'); await tap(page, 'Tab');
  await expect(on(1)).toHaveText('Last round');
  // B: back to the offers, once more to the ready button
  await press(page, 0, 1); await press(page, 0, 1); await press(page, 0, 0);
  expect((await state(page)).players[0].ready).toBe(true);
  await press(page, 0, 8); await press(page, 0, 8);
  await expect(on(0)).toHaveText('Last round');
  await push(page, 0, 1, 0);
  await expect(page.locator('.col').nth(0).locator('.scope .on')).toContainText('Whole run');
  expect((await state(page)).players[0].ready).toBe(true);
});

test('fits on small and large screens with one to four players', async ({ page }) => {
  test.setTimeout(120_000);
  for (let n = 1; n <= 4; n++) {
    await page.reload();
    await expect(page.locator('body')).toHaveClass(/loaded/);
    await page.evaluate(() => { (window as any).padCount = 4; });
    for (let i = 0; i < n; i++) await press(page, i, 0);
    await page.locator('#titleList [data-i="0"]').click();
    await mode(page).toBe('game');
    await openShop(page);
    for (const [width, height] of [[1280, 640], [1920, 1080]] as const) {
      await page.setViewportSize({ width, height });
      for (const name of ['offers', 'stats', 'round']) {
        await frames(page);
        await shot(page, `fit-${n}-${height}-${name}`);
        const cols = await page.locator('#shop .col').all();
        expect(cols).toHaveLength(n);
        let right = 0;
        for (const c of cols) {
          const r = (await c.boundingBox())!, foot = (await c.locator('.foot').boundingBox())!;
          expect(r.x).toBeGreaterThanOrEqual(right);
          expect(r.y + r.height).toBeLessThanOrEqual(height);
          expect(foot.y + foot.height).toBeLessThanOrEqual(r.y + r.height);
          right = r.x + r.width;
          // Nothing sticks out sideways
          expect(await c.evaluate((e) => [e, ...e.querySelectorAll('.page, nav, .foot, .change')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.className))).toEqual([]);
        }
        expect(right).toBeLessThanOrEqual(width);
        for (let i = 0; i < n; i++) await press(page, i, 8);
      }
    }
  }
});

test('names, tiers and one decimal: the card shows what an upgrade changes', async ({ page }) => {
  await page.locator('#slots .slot').first().click();
  await page.locator('#slots .name').fill('<b>Max');
  await page.locator('#titleList [data-i="0"]').click();
  await mode(page).toBe('game');
  await openShop(page);
  await page.evaluate(() => {
    const p = (window as any).__ROTBOX__.sim.players[0];
    p.abilities[1] = { id: 'rage', tier: 1 };
    p.offers[1] = { kind: 'ability', id: 'rage', rarity: 2, price: 58, sold: false };
    p.offers[4] = { kind: 'item', id: 'watch', rarity: 1, price: 28, sold: false };
  });
  await expect(page.locator('#shopCols header b')).toHaveText('<b>Max');
  await expect(page.locator('[data-row="1"]')).toContainText('20 s cooldown · Lasts: 4 s');
  await expect(page.locator('.change')).toContainText('Cooldown 24 s → 20 s');
  await expect(page.locator('.change')).toContainText('Lasts 2.8 s → 4 s');
  await expect(page.locator('[data-row="4"]')).toContainText('+18% Recharge speed');
});

test('the dinner bell: everybody reads whose fault it is, and the next wave is bigger', async ({ page }) => {
  await page.evaluate(() => { (window as any).padCount = 1; });
  await tap(page, 'Space');
  await press(page, 0, 0);
  await expect(page.locator('#slots .slot.on')).toHaveCount(2);
  await page.locator('#titleList [data-i="0"]').click();
  await mode(page).toBe('game');
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.god = true; });
  await openShop(page);
  await expect(page.locator('#shopOmens')).toBeHidden();
  await page.evaluate(() => { for (const p of (window as any).__ROTBOX__.sim.players) p.offers.push({ kind: 'item', id: 'bell', rarity: 0, price: 16, sold: false }); });
  const row = page.locator('.col').first().locator('[data-row="5"]');
  await expect(row).toContainText('Dinner Bell');
  await expect(row.locator('.pos')).toContainText('+60% Attack speed');
  await expect(row.locator('.neg')).toHaveText('50% more zombies');
  for (let i = 0; i < 4; i++) await tap(page, 'KeyS');
  await expect(row).toHaveClass(/cur/);
  await expect(page.locator('.change').first()).toContainText('50% more zombies');
  await tap(page, 'Enter');
  await expect(row).toContainText('Sold');
  const names = await page.locator('.col').first().textContent();
  await expect(page.locator('#shopOmens')).toHaveText(/^Next wave:? 50% more zombies \(.+\)$/);
  expect(names).toContain((await page.locator('#shopOmens').textContent())!.match(/\((.+)\)/)![1]);
  await shot(page, 'shop-omen');

  const usual = await page.evaluate(() => { const s = (window as any).__ROTBOX__.sim; const { wave } = s; for (const p of s.players) s.setReady(p.id, true); return wave; });
  await expect.poll(async () => (await state(page)).wave).toBe(usual + 1);
  await expect(page.locator('#banner i')).toHaveText(/^50% more zombies \(.+\)$/);
  await shot(page, 'wave-omen');
  expect(await page.evaluate(() => (window as any).__ROTBOX__.sim.spawnTotal)).toBe(Math.round(waveCount(usual + 1, 2) * 1.5));
});
