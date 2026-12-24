import { expect, test, type Page } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-explicit-any */
const state = (page: Page) => page.evaluate(() => {
  const r = (window as any).__ROTBOX__;
  return {
    mode: r.mode as string, wave: r.sim.wave as number, phase: r.sim.phase as string, time: r.sim.time as number, bullets: r.sim.bn as number,
    players: r.sim.players.map((p: any) => ({ x: p.x, y: p.y, face: p.face, hp: p.hp, money: p.money, active: p.active, ready: p.ready, weapons: p.weapons, abilityCd: [...p.abilityCd] })),
  };
});
let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  // Vier simulierte Xbox-Controller, per window.pads steuerbar
  await page.addInitScript(() => {
    const pads = [0, 1, 2, 3].map((index) => ({
      index, id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    }));
    (window as any).pads = pads;
    (window as any).padCount = 0;
    navigator.getGamepads = () => pads.slice(0, (window as any).padCount) as any;
  });
  await page.goto('/?seed=5');
  await expect(page.locator('body')).toHaveClass(/loaded/);
});
test.afterEach(() => expect(errors).toEqual([]));

const press = async (page: Page, pad: number, button: number) => {
  await page.evaluate(([p, b]) => { (window as any).pads[p!].buttons[b!].pressed = true; }, [pad, button]);
  await page.waitForTimeout(90);
  await page.evaluate(([p, b]) => { (window as any).pads[p!].buttons[b!].pressed = false; }, [pad, button]);
  await page.waitForTimeout(90);
};
const stick = (page: Page, pad: number, x: number, y: number) =>
  page.evaluate(([p, a, b]) => { (window as any).pads[p!].axes[0] = a; (window as any).pads[p!].axes[1] = b; }, [pad, x, y]);
const openShop = (page: Page, money: number) => page.evaluate((m) => {
  const s = (window as any).__ROTBOX__.sim;
  s.openShop();
  s.players.forEach((p: any) => { p.money = m; });
}, money);

test('Tastatur: beitreten, starten, laufen, schießen, schlagen, Fähigkeit, Pause', async ({ page }) => {
  await expect(page.locator('#startBtn')).toBeDisabled();
  await page.keyboard.press('KeyJ');
  await expect(page.locator('.slot.on')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await state(page)).mode).toBe('game');
  const before = (await state(page)).players[0];
  await page.keyboard.down('KeyD');
  await page.keyboard.down('KeyJ');
  await page.waitForTimeout(350);
  const mid = await state(page);
  expect(mid.players[0].x).toBeGreaterThan(before.x + 30);
  expect(mid.players[0].face).toBeCloseTo(0);
  expect(mid.bullets).toBeGreaterThan(0);
  await page.keyboard.up('KeyJ');
  await page.keyboard.press('KeyK', { delay: 60 });
  expect((await state(page)).players[0].active).toBe(1);
  await page.keyboard.press('KeyL', { delay: 60 });
  expect((await state(page)).players[0].abilityCd[0]).toBeGreaterThan(0);
  await page.keyboard.up('KeyD');
  await page.keyboard.press('Escape', { delay: 60 });
  await expect(page.locator('#pause')).toBeVisible();
  const t = (await state(page)).time;
  await page.waitForTimeout(200);
  expect((await state(page)).time).toBe(t);
  await page.keyboard.press('Escape', { delay: 60 });
  await expect.poll(async () => (await state(page)).mode).toBe('game');
});

test('vier Controller spielen gleichzeitig und kaufen getrennt ein', async ({ page }) => {
  await page.evaluate(() => { (window as any).padCount = 4; });
  for (let i = 0; i < 4; i++) await press(page, i, 0);
  await expect(page.locator('.slot.on')).toHaveCount(4);
  await press(page, 0, 9);
  await expect.poll(async () => (await state(page)).mode).toBe('game');
  const a = await state(page);
  expect(a.players).toHaveLength(4);
  await stick(page, 0, 1, 0); await stick(page, 1, -1, 0); await stick(page, 2, 0, 1); await stick(page, 3, 0, -1);
  await page.waitForTimeout(500);
  const b = await state(page);
  expect(b.players[0].x).toBeGreaterThan(a.players[0].x + 30);
  expect(b.players[1].x).toBeLessThan(a.players[1].x - 30);
  expect(b.players[2].y).toBeGreaterThan(a.players[2].y + 30);
  expect(b.players[3].y).toBeLessThan(a.players[3].y - 30);
  for (let i = 0; i < 4; i++) await stick(page, i, 0, 0);

  await openShop(page, 500);
  await expect(page.locator('#shop .col')).toHaveCount(4);
  // Jede Spalte muss ohne Scrollen auf den Schirm passen
  for (const box of await page.locator('#shop .col').all()) { const r = (await box.boundingBox())!; expect(r.y + r.height).toBeLessThanOrEqual(1080); }
  await press(page, 1, 0); // Spieler 2 kauft das markierte Angebot
  const c = await state(page);
  expect(c.players[1].money).toBeLessThan(500);
  expect(c.players[0].money).toBe(500);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/shop4.png` });
  for (let i = 0; i < 4; i++) { await press(page, i, 1); await press(page, i, 0); }
  await expect.poll(async () => (await state(page)).wave).toBe(2);
  expect((await state(page)).mode).toBe('game');
});

test('Shop mit der Maus: Waffe auf Platz 2 legen, dann weiter', async ({ page }) => {
  await page.keyboard.press('KeyJ');
  await page.locator('#startBtn').click();
  await expect.poll(async () => (await state(page)).mode).toBe('game');
  await openShop(page, 500);
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.players[0].offers[2] = { kind: 'weapon', id: 'katana', rarity: 3, price: 90, sold: false }; });
  await page.locator('[data-row="2"]').click();
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/shop1.png` });
  await page.locator('[data-row="2"] [data-slot="1"]').click();
  const s = await state(page);
  expect(s.players[0].weapons.map((w: any) => w.id)).toEqual(['pistol', 'katana']);
  expect(s.players[0].money).toBe(410);
  await page.getByText('Bereit', { exact: true }).click();
  await expect.poll(async () => (await state(page)).wave).toBe(2);
});

test('Niederlage zeigt Ergebnis und erlaubt Neustart', async ({ page }) => {
  await page.keyboard.press('KeyJ');
  await expect(page.locator('.slot.on')).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await state(page)).mode).toBe('game');
  await page.evaluate(() => { const s = (window as any).__ROTBOX__.sim; s.hurtPlayer(s.players[0], 999, 0, 0); });
  await expect(page.locator('#over')).toBeVisible();
  await expect(page.locator('#overText')).toContainText('Überrannt');
  await page.waitForTimeout(1000);
  await page.keyboard.press('KeyJ', { delay: 60 });
  await expect.poll(async () => (await state(page)).mode).toBe('game');
  expect((await state(page)).players[0].hp).toBe(100);
});
