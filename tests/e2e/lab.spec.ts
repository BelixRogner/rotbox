import { expect, test, type Page } from '@playwright/test';
import { frames, shot, state } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/?lab=knight');
  await expect(page.locator('body')).toHaveClass(/loaded/);
  await frames(page);
});
test.afterEach(() => expect(errors).toEqual([]));

const player = async (page: Page) => (await state(page)).players[0]!;
const sim = <T>(page: Page, what: string) => page.evaluate((code) => new Function('sim', `return ${code}`)((window as any).__ROTBOX__.sim), what) as Promise<T>;
const press = async (page: Page, key: string) => { await page.keyboard.press(key, { delay: 60 }); await frames(page); };

/** Neither side panel may reach the middle of the screen, where the player is */
async function middleIsFree(page: Page): Promise<void> {
  const { width } = page.viewportSize()!, left = (await page.locator('#showcase').boundingBox())!, right = (await page.locator('#lab').boundingBox())!;
  expect(left.x + left.width).toBeLessThan(width / 2 - 150);
  expect(right.x).toBeGreaterThan(width / 2 + 150);
}

test('the showcase presents characters, and a click or the arrows change the one being played', async ({ page }) => {
  const showcase = page.locator('#showcase'), card = showcase.locator('.card.sel');
  await expect(card.locator('h4')).toContainText('Knight');
  await expect(card.locator('h4 .new')).toHaveText('NEW');
  await expect(card.locator('canvas')).toHaveCount(2);
  await expect(card).toContainText('Shield Bash');
  await expect(card).toContainText('Shields');
  await middleIsFree(page);
  await shot(page, 'showcase-1080');
  await page.setViewportSize({ width: 1280, height: 720 });
  await frames(page);
  await middleIsFree(page);
  await shot(page, 'showcase-720');

  await press(page, 'ArrowRight');
  expect((await player(page)).char).toBe('builder');
  await press(page, 'ArrowLeft');
  expect((await player(page)).char).toBe('knight');
  await showcase.locator('[data-a="pick"][data-v="ninja"]').click();
  await expect(card.locator('h4')).toContainText('Ninja');
  expect((await player(page)).char).toBe('ninja');
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);

  // Closed and opened again, with the key and with the button
  await press(page, 'KeyB');
  await expect(showcase).toBeHidden();
  await page.locator('#showcaseOpen').click();
  await expect(showcase).toBeVisible();
});

test('weapons, abilities and items are tried with one click, the panel only offers weapons that fit', async ({ page }) => {
  const showcase = page.locator('#showcase'), panel = page.locator('#lab');
  await expect(panel.locator('[data-a="weapon"][data-v="smg"]')).toHaveCount(0);
  await panel.locator('[data-a="allWeapons"]').click();
  await expect(panel.locator('[data-a="weapon"][data-v="smg"]')).toHaveCount(2);

  await showcase.locator('[data-a="tab"][data-v="weapon"]').click();
  await showcase.locator('[data-a="pick"][data-v="tower"]').click();
  expect((await player(page)).weapons[1].id).toBe('tower');
  await showcase.locator('[data-a="tab"][data-v="ability"]').click();
  await showcase.locator('[data-a="pick"][data-v="grenade"]').click();
  expect(await sim(page, 'sim.players[0].abilities[1].id')).toBe('grenade');
  await showcase.locator('[data-a="tab"][data-v="item"]').click();
  await showcase.locator('[data-a="pick"][data-v="steak"]').click();
  await showcase.locator('[data-a="more"]').click();
  expect(await sim(page, 'sim.players[0].items.steak')).toBe(2);

  await showcase.locator('nav [data-a="scene"][data-v="spitters"]').click();
  expect(await sim(page, 'sim.zn')).toBe(15);
  expect(await sim(page, 'sim.god')).toBe(true);
  await showcase.locator('[data-a="god"]').click();
  expect(await sim(page, 'sim.god')).toBe(false);
});

test('the demo plays by itself until a key is pressed', async ({ page }) => {
  const demo = page.locator('#showcase [data-a="demo"]'), start = await player(page);
  await demo.click();
  await expect(demo).toHaveClass('on');
  await expect.poll(async () => { const p = await player(page); return Math.hypot(p.x - start.x, p.y - start.y); }).toBeGreaterThan(40);
  await press(page, 'KeyR');
  await expect(demo).toHaveClass('');
});

test('verdicts are kept and copied, typing a note steers nobody', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const card = page.locator('#showcase .card.sel'), before = await player(page);
  await card.locator('[data-a="up"]').click();
  await card.locator('input').click();
  await page.keyboard.type('wasd: big shield', { delay: 20 });
  await frames(page);
  const after = await player(page);
  expect([after.x, after.y]).toEqual([before.x, before.y]);
  await expect(page.locator('#showcase')).toBeVisible(); // the b did not close it
  await page.locator('#showcase [data-a="copy"]').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('👍 Knight [knight]: wasd: big shield');
  await page.reload();
  await expect(page.locator('#showcase .card.sel input')).toHaveValue('wasd: big shield');
  await expect(page.locator('#showcase .card.sel [data-a="up"]')).toHaveClass('on');
});
