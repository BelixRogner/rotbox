import { expect, test, type Page } from '@playwright/test';
import { fakePads, frames, press, shot, state, stick } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await fakePads(page);
  await page.goto('/?seed=5');
  await expect(page.locator('body')).toHaveClass(/loaded/);
});
test.afterEach(() => expect(errors).toEqual([]));

const openShop = (page: Page, money: number) => page.evaluate((m) => {
  const s = (window as any).__ROTBOX__.sim;
  s.openShop();
  s.players.forEach((p: any) => { p.money = m; });
}, money);
const mode = (page: Page) => expect.poll(async () => (await state(page)).mode);

async function startWithKeyboard(page: Page): Promise<void> {
  await page.keyboard.press('KeyJ', { delay: 60 });
  await expect(page.locator('#slots .slot.on')).toHaveCount(1);
  await page.keyboard.press('Enter', { delay: 60 });
  await mode(page).toBe('setup');
  await frames(page);
  await page.keyboard.press('Enter', { delay: 60 }); // start is highlighted
  await mode(page).toBe('game');
  await frames(page); // the game has to see Enter released before the next key
}

test('keyboard: join, start, move, shoot, strike, ability, pause', async ({ page }) => {
  await shot(page, 'title');
  await startWithKeyboard(page);
  const before = (await state(page)).players[0];
  await page.keyboard.down('KeyD');
  await page.keyboard.down('KeyJ');
  await expect.poll(async () => (await state(page)).bullets).toBeGreaterThan(0);
  await expect.poll(async () => (await state(page)).players[0].x).toBeGreaterThan(before.x + 30);
  expect((await state(page)).players[0].face).toBeCloseTo(0);
  await page.keyboard.up('KeyJ');
  await page.keyboard.press('KeyK', { delay: 60 });
  expect((await state(page)).players[0].active).toBe(1);
  await page.keyboard.press('KeyL', { delay: 60 });
  expect((await state(page)).players[0].abilityCd[0]).toBeGreaterThan(0);
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Escape', { delay: 60 });
  await expect(page.locator('#pause')).toBeVisible();
  const time = (await state(page)).time;
  await page.waitForTimeout(200);
  expect((await state(page)).time).toBe(time);
  await page.keyboard.press('Escape', { delay: 60 });
  await mode(page).toBe('game');
});

test('walk backwards: WASD moves, arrows aim, space and V attack; nobody aims for the player', async ({ page }) => {
  await page.keyboard.press('Space', { delay: 60 });
  await expect(page.locator('#slots .slot.on')).toHaveCount(1);
  await page.keyboard.press('Enter', { delay: 60 });
  await mode(page).toBe('setup');
  await frames(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await mode(page).toBe('game');
  const before = (await state(page)).players[0];
  await page.keyboard.down('KeyA'); await page.keyboard.down('ArrowRight'); await page.keyboard.down('Space');
  await expect.poll(async () => (await state(page)).players[0].x).toBeLessThan(before.x - 30);
  await expect.poll(async () => (await state(page)).bullets).toBeGreaterThan(0);
  expect((await state(page)).players[0].face).toBeCloseTo(0);
  await page.keyboard.up('Space');
  await page.keyboard.press('AltLeft', { delay: 60 });
  expect((await state(page)).players[0].active).toBe(1);
  // Shooting goes on while Alt is held, V still strikes as well
  await page.keyboard.down('AltLeft'); await frames(page, 3);
  await page.keyboard.down('Space'); await page.keyboard.up('AltLeft');
  await expect.poll(async () => (await state(page)).players[0].active).toBe(0);
  await page.keyboard.up('Space');
  await page.keyboard.press('KeyV', { delay: 60 });
  expect((await state(page)).players[0].active).toBe(1);
  await page.keyboard.up('KeyA'); await page.keyboard.up('ArrowRight');

  await page.keyboard.press('Escape', { delay: 60 });
  await page.getByRole('button', { name: 'Settings' }).click();
  await shot(page, 'menu');
  // Every quick tap of an arrow key counts in menus
  const current = () => page.locator('#settingsList .cur').getAttribute('data-i');
  const first = Number(await current());
  for (let i = 0; i < 3; i++) { await page.keyboard.press('ArrowDown', { delay: 40 }); await frames(page, 3); }
  expect(Number(await current())).toBe(first + 3);
  // People aim themselves, also when an older version has remembered automatic aiming
  await expect(page.locator('#settingsList')).not.toContainText('Aiming');
  await page.evaluate(() => { localStorage.setItem('rotbox.autoaim', '1'); });
  await page.reload();

  await startWithKeyboard(page);
  await page.evaluate(() => { const s = (window as any).__ROTBOX__.sim, q = s.players[0]; s.god = true; s.map.solid.fill(0); q.face = 0; s.spawnZombie(4, q.x - 250, q.y, 0); });
  await frames(page, 60);
  expect((await state(page)).players[0].face).toBe(0);
});

test('keyboard and mouse: click a slot, aim with the mouse, attack with its buttons', async ({ page }) => {
  // Clicking a slot takes over the seat of keyboard 1, because both use the same keys
  await page.keyboard.press('Space', { delay: 60 });
  await expect(page.locator('#slots .slot.on')).toContainText('Keyboard WASD');
  await page.locator('#slots .slot').nth(1).click();
  await expect(page.locator('#slots .slot.on')).toHaveCount(1);
  await expect(page.locator('#slots .slot.on')).toContainText('Keyboard + mouse');
  await mode(page).toBe('title');
  await shot(page, 'mouse-title');
  await page.keyboard.press('Enter', { delay: 60 });
  await mode(page).toBe('setup');
  await frames(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await mode(page).toBe('game');
  await page.evaluate(() => { const s = (window as any).__ROTBOX__.sim; s.god = true; s.map.solid.fill(0); });
  await expect(page.locator('#players')).toContainText('Mouse L');

  // Walks to the left and looks to the right
  const before = (await state(page)).players[0];
  await page.mouse.move(1900, 540);
  await page.keyboard.down('KeyA');
  await expect.poll(async () => (await state(page)).players[0].x).toBeLessThan(before.x - 30);
  expect(Math.cos((await state(page)).players[0].face)).toBeGreaterThan(0.9);
  await page.keyboard.up('KeyA');
  await page.mouse.move(960, 5);
  await expect.poll(async () => Math.sin((await state(page)).players[0].face)).toBeLessThan(-0.7);
  expect((await state(page)).bullets).toBe(0);
  await page.mouse.down();
  await expect.poll(async () => (await state(page)).bullets).toBeGreaterThan(0);
  await shot(page, 'mouse-game');
  await page.mouse.up();
  await page.mouse.click(960, 5, { button: 'right', delay: 60 });
  await expect.poll(async () => (await state(page)).players[0].active).toBe(1);
  await page.keyboard.press('KeyQ', { delay: 60 });
  await expect.poll(async () => (await state(page)).players[0].abilityCd[0]).toBeGreaterThan(0);

  // One click in the shop buys once, whatever row the keys have selected
  await openShop(page, 500);
  await mode(page).toBe('shop');
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.players[0].offers[2] = { kind: 'item', id: 'steak', rarity: 0, price: 20, sold: false }; });
  await page.locator('[data-row="2"]').click();
  await frames(page);
  expect((await state(page)).players[0].money).toBe(480);
  await shot(page, 'mouse-shop');
});

test('keyboard and mouse: the menu opens while a controller is missing', async ({ page }) => {
  await page.evaluate(() => { (window as any).padCount = 1; });
  await press(page, 0, 0);
  await page.locator('#slots .slot').nth(1).click();
  await expect(page.locator('#slots .slot.on')).toHaveCount(2);
  await page.keyboard.press('Enter', { delay: 60 });
  await mode(page).toBe('setup');
  await frames(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await mode(page).toBe('game');
  await page.evaluate(() => { (window as any).padCount = 0; });
  await frames(page);
  await page.keyboard.press('Escape', { delay: 60 });
  await frames(page);
  await mode(page).toBe('pause');
});

test('controller: the right stick aims, RT shoots', async ({ page }) => {
  await page.evaluate(() => { (window as any).padCount = 1; });
  await press(page, 0, 0);
  await expect(page.locator('#slots .slot.on')).toHaveCount(1);
  await press(page, 0, 9);
  await mode(page).toBe('setup');
  await press(page, 0, 9);
  await mode(page).toBe('game');
  const before = (await state(page)).players[0];
  await page.evaluate(() => { const g = (window as any).pads[0]; g.axes = [-1, 0, 1, 0]; g.buttons[7].pressed = true; });
  await expect.poll(async () => (await state(page)).players[0].x).toBeLessThan(before.x - 30);
  await expect.poll(async () => (await state(page)).bullets).toBeGreaterThan(0);
  expect((await state(page)).players[0].face).toBeCloseTo(0);
});

test('four controllers play at once and shop separately', async ({ page }) => {
  await page.evaluate(() => { (window as any).padCount = 4; });
  for (let i = 0; i < 4; i++) await press(page, i, 0);
  await expect(page.locator('#slots .slot.on')).toHaveCount(4);
  await press(page, 0, 9);
  await mode(page).toBe('setup');
  await press(page, 0, 9);
  await mode(page).toBe('game');
  const a = await state(page);
  expect(a.players).toHaveLength(4);
  await stick(page, 0, 1, 0); await stick(page, 1, -1, 0); await stick(page, 2, 0, 1); await stick(page, 3, 0, -1);
  await expect.poll(async () => { const b = await state(page); return b.players[0].x - a.players[0].x > 30 && a.players[1].x - b.players[1].x > 30 && b.players[2].y - a.players[2].y > 30 && a.players[3].y - b.players[3].y > 30; }).toBe(true);
  for (let i = 0; i < 4; i++) await stick(page, i, 0, 0);

  await openShop(page, 500);
  await expect(page.locator('#shop .col')).toHaveCount(4);
  // Every column has to fit on the screen without scrolling
  for (const c of await page.locator('#shop .col').all()) { const r = (await c.boundingBox())!; expect(r.y + r.height).toBeLessThanOrEqual(1080); }
  await press(page, 1, 0); // player 2 buys the highlighted offer
  const c = await state(page);
  expect(c.players[1].money).toBeLessThan(500);
  expect(c.players[0].money).toBe(500);
  await shot(page, 'shop4');
  for (let i = 0; i < 4; i++) { await press(page, i, 1); await press(page, i, 0); }
  await expect.poll(async () => (await state(page)).wave).toBe(2);
  await mode(page).toBe('game');
});

test('shop with the mouse: put a weapon into slot 2 and go on', async ({ page }) => {
  await page.locator('#titleList [data-i="0"]').click();
  await page.locator('#setupList [data-i="0"]').click();
  await mode(page).toBe('game');
  await openShop(page, 500);
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.players[0].offers[2] = { kind: 'weapon', id: 'katana', rarity: 3, price: 90, sold: false }; });
  await page.locator('[data-row="2"]').click();
  await page.locator('[data-row="2"] [data-slot="1"]').click();
  const s = await state(page);
  expect(s.players[0].weapons.map((w: any) => w.id)).toEqual(['pistol', 'katana']);
  expect(s.players[0].money).toBe(410);
  await page.getByText('Ready', { exact: true }).click();
  await expect.poll(async () => (await state(page)).wave).toBe(2);
});

test('shop with the keyboard: Esc opens the menu, Enter picks there and is not ready afterwards', async ({ page }) => {
  await startWithKeyboard(page);
  await openShop(page, 100);
  await mode(page).toBe('shop');
  await expect(page.locator('.row.go')).toHaveText('Ready');
  await shot(page, 'shop1');
  await page.keyboard.press('Escape', { delay: 60 });
  await mode(page).toBe('pause');
  // In the menu, Enter picks the highlighted entry instead of always resuming
  await page.keyboard.press('KeyS', { delay: 60 });
  await page.keyboard.press('Enter', { delay: 60 });
  await mode(page).toBe('settings');
  await frames(page);
  await page.keyboard.press('Escape', { delay: 60 });
  await mode(page).toBe('pause');
  await frames(page);
  await page.keyboard.press('Escape', { delay: 60 });
  await mode(page).toBe('shop');
  await frames(page);
  // Q goes to the ready button
  await page.keyboard.press('KeyQ', { delay: 60 });
  await frames(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await expect.poll(async () => (await state(page)).wave).toBe(2);
  await mode(page).toBe('game');
});

test('the FPS counter can be switched on in the menu and is remembered', async ({ page }) => {
  await startWithKeyboard(page);
  await page.keyboard.press('Escape', { delay: 60 });
  await expect(page.locator('#debug')).toHaveText('');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Graphics' }).click();
  await page.getByRole('button', { name: 'FPS counter: off' }).click();
  await expect(page.locator('#debug')).toHaveText(/^\d+ FPS$/);
  await page.reload();
  await expect(page.locator('#debug')).toHaveText(/^\d+ FPS$/);
});

test('graphics: limit, resolution and effects work at once and are remembered', async ({ page }) => {
  const button = (name: string | RegExp) => page.locator('#graphicsList').getByRole('button', { name });
  const width = () => page.evaluate(() => document.querySelector('canvas')!.width);
  await startWithKeyboard(page);
  const full = await width();
  await page.keyboard.press('Escape', { delay: 60 });
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Graphics' }).click();
  await button('FPS counter: off').click();
  for (let i = 0; i < 4; i++) await button(/^FPS limit/).click();
  await expect(button(/^FPS limit/)).toContainText('30 FPS');
  await expect.poll(async () => Number.parseInt(await page.locator('#debug').innerText())).toBeLessThanOrEqual(32);
  await button(/^Resolution/).click();
  await button(/^Effects/).click();
  await expect(button(/^Effects/)).toContainText('low');
  expect(Math.abs((await width()) - full * 0.75)).toBeLessThan(2);
  await shot(page, 'graphics');
  await page.keyboard.press('Escape', { delay: 60 });
  await expect(page.locator('#settingsList .cur')).toHaveText('Graphics');
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/loaded/);
  await expect.poll(async () => Math.abs((await width()) - full * 0.75)).toBeLessThan(2);
});

test('defeat shows the result and allows a restart', async ({ page }) => {
  await startWithKeyboard(page);
  await page.evaluate(() => { const s = (window as any).__ROTBOX__.sim; s.hurtPlayer(s.players[0], 999, 0, 0); });
  await expect(page.locator('#overText')).toContainText('Overrun');
  await page.waitForTimeout(1000);
  await page.keyboard.press('KeyJ', { delay: 60 });
  await mode(page).toBe('game');
  expect((await state(page)).players[0].hp).toBe(100);
});

test('language can be switched and is remembered', async ({ page }) => {
  const entry = page.locator('#titleList [data-i="3"]');
  await expect(entry).toHaveText('Language: English');
  await entry.click();
  await expect(entry).toHaveText('Sprache: Deutsch');
  await expect(page.locator('.lead')).toContainText('Laufen');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page.reload();
  await expect(page.locator('.lead')).toContainText('Laufen');
  await page.locator('#titleList [data-i="0"]').click();
  await page.locator('#setupList [data-i="0"]').click();
  await mode(page).toBe('game');
  await expect(page.locator('#wave')).toHaveText('Welle 1');
  await openShop(page, 100);
  await expect(page.locator('#shopTitle')).toHaveText('Welle 1 überstanden');
  await expect(page.locator('#shopCols')).toContainText('Verbandskasten');
});

test('lab: pick a weapon and an enemy with the mouse, attack with Space', async ({ page }) => {
  await expect(page.locator('#lab')).toBeHidden();
  await page.locator('#titleList [data-i="4"]').click();
  await mode(page).toBe('game');
  const panel = page.locator('#lab'), total = panel.locator('[data-n="total"]');
  await expect(panel).toBeVisible();
  const enemies = () => page.evaluate(() => (window as any).__ROTBOX__.sim.zn as number);
  await panel.locator('[data-a="weapon"][data-v="smg"][data-s="0"]').click();
  await expect(panel.locator('[data-v="smg"][data-s="0"]')).toHaveClass('on');
  await panel.locator('[data-a="frozen"]').click();
  await panel.locator('[data-a="amount"][data-v="1"]').click();
  await panel.locator('[data-a="spawn"][data-v="4"]').click();
  expect(await enemies()).toBe(1);
  await expect(total).toHaveText('0');
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await shot(page, 'lab');
  await page.keyboard.down('Space');
  await expect(total).not.toHaveText('0');
  await page.keyboard.up('Space');
  await page.keyboard.press('Space', { delay: 60 });
  expect(await enemies()).toBeLessThanOrEqual(1);
  expect((await state(page)).players[0].weapons[0].id).toBe('smg');

  await page.keyboard.press('Escape', { delay: 60 });
  await expect(page.locator('#pause')).toBeVisible();
  await expect(panel).toBeHidden();
  await page.getByRole('button', { name: 'Main menu' }).click();
  await mode(page).toBe('title');
  await expect(panel).toBeHidden();
});

test('German browsers start in German', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'de-DE' }), page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('#titleList [data-i="1"]')).toHaveText('Online-Spiel erstellen');
  await context.close();
});

test('the light stays on the player after the window was resized', async ({ page }) => {
  await startWithKeyboard(page);
  await page.setViewportSize({ width: 1000, height: 700 });
  await page.waitForTimeout(300);
  const [w, h] = await page.evaluate(() => { const c = document.querySelector('canvas')!; return [c.clientWidth, c.clientHeight]; });
  expect([w, h]).toEqual([1000, 700]);
  await shot(page, 'resized');
});

// The other tests open /?seed=5, and runs with a test query are never saved
const open = async (page: Page) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/loaded/);
};
const reload = async (page: Page) => {
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/loaded/);
};
const resume = async (page: Page) => page.locator('#pauseList [data-i="0"]').click();

test('a reload in the middle of a wave continues the run, paused', async ({ page }) => {
  await open(page);
  await startWithKeyboard(page);
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(300);
  await page.keyboard.up('KeyD');
  await page.evaluate(() => { const p = (window as any).__ROTBOX__.sim.players[0]; p.money = 77; p.hp = 63; });
  await page.keyboard.press('Escape', { delay: 60 });
  await mode(page).toBe('pause');
  const before = await state(page);
  await reload(page);
  await mode(page).toBe('pause');
  const after = await state(page);
  expect([after.wave, after.time]).toEqual([before.wave, before.time]);
  expect(after.players[0]).toEqual(before.players[0]);
  await shot(page, 'restored');
  await page.keyboard.press('Escape', { delay: 60 });
  await mode(page).toBe('game');
  await expect.poll(async () => (await state(page)).time).toBeGreaterThan(before.time);
});

test('a reload in the shop keeps the offers', async ({ page }) => {
  const offers = () => page.evaluate(() => JSON.stringify((window as any).__ROTBOX__.sim.players[0].offers));
  await open(page);
  await startWithKeyboard(page);
  await openShop(page, 100);
  await mode(page).toBe('shop');
  const before = await offers();
  await reload(page);
  await mode(page).toBe('pause');
  await resume(page);
  await mode(page).toBe('shop');
  await expect(page.locator('#shop .col')).toHaveCount(1);
  expect(await offers()).toBe(before);
  await page.getByText('Ready', { exact: true }).click();
  await expect.poll(async () => (await state(page)).wave).toBe(2);
});

test('after going to the main menu a reload shows the title', async ({ page }) => {
  await open(page);
  await startWithKeyboard(page);
  await page.keyboard.press('Escape', { delay: 60 });
  await page.getByRole('button', { name: 'Main menu' }).click();
  await reload(page);
  await mode(page).toBe('title');
});

test('the lab is not saved', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Lab', exact: true }).click();
  await mode(page).toBe('game');
  await reload(page);
  await mode(page).toBe('title');
});

test('a lost run does not come back', async ({ page }) => {
  await open(page);
  await startWithKeyboard(page);
  await page.evaluate(() => { const s = (window as any).__ROTBOX__.sim; s.hurtPlayer(s.players[0], 999, 0, 0); });
  await mode(page).toBe('over');
  await reload(page);
  await mode(page).toBe('title');
});

test('a controller that is not reported after a reload keeps its seat, the keyboard can resume', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { (window as any).padCount = 1; });
  await press(page, 0, 0);
  await press(page, 0, 9);
  await mode(page).toBe('setup');
  await press(page, 0, 9);
  await mode(page).toBe('game');
  await reload(page); // the fake starts without controllers again
  await mode(page).toBe('pause');
  await page.keyboard.press('Enter', { delay: 60 });
  await mode(page).toBe('game');
  const x = (await state(page)).players[0].x;
  await page.evaluate(() => { (window as any).padCount = 1; });
  await stick(page, 0, 1, 0);
  await expect.poll(async () => (await state(page)).players[0].x).toBeGreaterThan(x + 30);
});
