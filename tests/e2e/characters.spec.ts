import { expect, test } from '@playwright/test';
import { fakePads, frames, shot, state } from './helpers';

let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await fakePads(page);
  // No ?seed: such runs are not saved, and this test reloads into its run
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/loaded/);
});
test.afterEach(() => expect(errors).toEqual([]));

test('the ninja vanishes and shows up again', async ({ page }) => {
  const name = page.locator('#slots .slot.on strong');
  await page.keyboard.press('Space', { delay: 60 });
  await expect(name).toHaveText('All-Rounder');
  // To the left until it is the ninja's turn
  for (let i = 0; i < 20 && (await name.textContent()) !== 'Ninja'; i++) {
    await frames(page);
    const before = await name.textContent();
    await page.keyboard.press('KeyA', { delay: 60 });
    await expect(name).not.toHaveText(before!);
  }
  await expect(name).toHaveText('Ninja');
  await frames(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await expect.poll(async () => (await state(page)).mode).toBe('setup');
  await frames(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await expect.poll(async () => (await state(page)).mode).toBe('game');
  await frames(page);
  const left = page.locator('.cell .left').nth(0), vanished = () => page.evaluate(() => (window as unknown as { __ROTBOX__: { sim: { players: { vanish: number }[] } } }).__ROTBOX__.sim.players[0]!.vanish > 0);
  await page.keyboard.press('KeyQ', { delay: 60 });
  await expect.poll(vanished).toBe(true);
  await expect(left).toHaveText(/^\d\.\d s$/);
  await shot(page, 'vanished');
  // The same key ends it early
  await frames(page);
  await page.keyboard.press('KeyQ', { delay: 60 });
  await expect.poll(vanished).toBe(false);
  await expect(left).toHaveText('');
  await shot(page, 'appeared');
});

test('choose a character with keys and mouse, play it, and find it again after a reload', async ({ page }) => {
  const slot = page.locator('#slots .slot.on'), name = slot.locator('strong');
  await page.keyboard.press('Space', { delay: 60 });
  await expect(name).toHaveText('All-Rounder');
  await frames(page);
  await page.keyboard.press('KeyD', { delay: 60 });
  await expect(name).toHaveText('Acrobat');
  await frames(page);
  await page.keyboard.press('KeyA', { delay: 60 });
  await expect(name).toHaveText('All-Rounder');
  await slot.locator('[data-step="1"]').click();
  await expect(name).toHaveText('Acrobat');
  await shot(page, 'characters');

  await page.keyboard.press('Enter', { delay: 60 });
  await expect.poll(async () => (await state(page)).mode).toBe('setup');
  await frames(page);
  await page.keyboard.press('Enter', { delay: 60 });
  await expect.poll(async () => (await state(page)).mode).toBe('game');
  await frames(page);
  expect((await state(page)).players[0]).toMatchObject({ char: 'acrobat' });
  await page.keyboard.down('KeyD');
  await page.keyboard.press('KeyQ', { delay: 60 });
  await expect.poll(async () => (await state(page)).players[0].abilityCd[0]).toBeGreaterThan(0);
  await page.keyboard.up('KeyD');
  await shot(page, 'dive-roll');

  await page.reload();
  await expect(page.locator('body')).toHaveClass(/loaded/);
  // The run comes back paused, with the same character
  expect((await state(page)).players[0]).toMatchObject({ char: 'acrobat' });
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(name).toHaveText('Acrobat');
  // Also without a saved run
  await page.reload();
  await expect(page.locator('body')).toHaveClass(/loaded/);
  await page.keyboard.press('Space', { delay: 60 });
  await expect(name).toHaveText('Acrobat');
});
