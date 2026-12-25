import { expect, test } from '@playwright/test';
import { fakePads, frames, press, shot, state, stick } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
test('set up a game with a bot and friendly fire, remember it, and restart with the same', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await fakePads(page, 1);
  await page.goto('/?seed=5');
  await expect(page.locator('body')).toHaveClass(/loaded/);
  const entry = (i: number) => page.locator(`#setupList [data-i="${i}"]`);
  const mode = () => expect.poll(async () => (await state(page)).mode);
  const run = () => page.evaluate(() => {
    const s = (window as any).__ROTBOX__.sim;
    return { friendlyFire: s.friendlyFire as boolean, cpu: s.players.map((p: any) => p.cpu) as (string | null)[] };
  });

  await press(page, 0, 0);
  await press(page, 0, 0);
  await mode().toBe('setup');
  await expect(entry(0)).toHaveClass('cur');
  await entry(1).click();
  await expect(entry(1)).toHaveText('Friendly fire: on');
  // Down to the bots, then right and left change the number
  for (let i = 0; i < 2; i++) { await stick(page, 0, 0, 1); await frames(page); await stick(page, 0, 0, 0); await frames(page); }
  await expect(entry(2)).toHaveClass('cur');
  await stick(page, 0, 1, 0); await frames(page); await stick(page, 0, 0, 0); await frames(page);
  await expect(entry(2)).toHaveText('Bots: 1');
  await entry(3).click();
  await expect(entry(3)).toHaveText('Bot skill: hard');
  await shot(page, 'setup');
  await entry(4).click();
  await mode().toBe('title');

  await page.locator('#titleList [data-i="0"]').click();
  await expect(entry(2)).toHaveText('Bots: 1');
  await entry(0).click();
  await mode().toBe('game');
  expect(await run()).toEqual({ friendlyFire: true, cpu: [null, 'hard'] });
  await expect(page.locator('#players .pl')).toHaveCount(2);
  await expect(page.locator('#players .pl.far')).toContainText('Bot');

  // The bot shops by itself, only the person has a column
  await page.evaluate(() => (window as any).__ROTBOX__.sim.openShop());
  await expect(page.locator('#shop .col')).toHaveCount(1);
  await expect.poll(async () => (await state(page)).players[1].ready).toBe(true);
  await press(page, 0, 9);
  await mode().toBe('pause');
  await press(page, 0, 9);

  await page.evaluate(() => { const s = (window as any).__ROTBOX__.sim; s.startWave(); s.players.forEach((p: any) => s.hurtPlayer(p, 9999, 0, 0)); });
  await mode().toBe('over');
  await page.locator('#overList [data-i="0"]').click();
  await mode().toBe('game');
  expect(await run()).toEqual({ friendlyFire: true, cpu: [null, 'hard'] });
  expect(errors).toEqual([]);
});
