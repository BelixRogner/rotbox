import { expect, test } from '@playwright/test';
import { fakePads, frames, press, shot, state } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
test('supplies: rounds and litres in the player panel, reload by key and by right stick', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await fakePads(page);
  await page.goto('/?seed=5');
  await expect(page.locator('body')).toHaveClass(/loaded/);
  await page.keyboard.press('Space', { delay: 60 });
  await page.evaluate(() => { (window as any).padCount = 1; });
  await press(page, 0, 0);
  await expect(page.locator('#slots .slot.on')).toHaveCount(2);
  await page.keyboard.press('Enter', { delay: 60 });
  await expect.poll(async () => (await state(page)).mode).toBe('setup');
  await frames(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await expect.poll(async () => (await state(page)).mode).toBe('game');
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.god = true; });

  const cell = page.locator('#players .pl').first().locator('.cell').first(), ammo = cell.locator('.ammo');
  const player = (i: number) => page.evaluate((n) => { const p = (window as any).__ROTBOX__.sim.players[n]; return { left: p.ammo[0] as number, reload: p.reload as number }; }, i);
  await expect(ammo).toContainText('12/12');
  await page.keyboard.press('KeyJ', { delay: 60 });
  await expect(ammo).not.toContainText('12/12');
  await page.keyboard.press('KeyR', { delay: 60 });
  await expect(cell.locator('span')).toHaveText('Reloading');
  await shot(page, 'reloading');
  await expect(ammo).toContainText('12/12');
  await expect(cell.locator('span')).toHaveText('Pistol');

  await press(page, 0, 7); // RT
  await expect.poll(async () => (await player(1)).left).toBeLessThan(12);
  await press(page, 0, 11); // right stick
  await expect.poll(async () => (await player(1)).reload).toBeGreaterThan(0);
  await expect.poll(async () => (await player(1)).left).toBe(12);

  await page.evaluate(() => { const s = (window as any).__ROTBOX__.sim, p = s.players[0]; p.weapons[0] = { id: 'flamer', tier: 1 }; s.fillWeapons(p); p.ammo[0] = 64; });
  await expect(ammo).toContainText('6.4 / 10 l');
  await page.keyboard.press('KeyR', { delay: 60 });
  await expect(cell.locator('span')).toHaveText('Changing tank');
  await shot(page, 'tank');
  expect(errors).toEqual([]);
});
