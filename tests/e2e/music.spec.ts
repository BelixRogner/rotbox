import { expect, test, type Page } from '@playwright/test';
import { fakePads, frames, press, shot, state } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await fakePads(page);
});
test.afterEach(() => expect(errors).toEqual([]));

const open = async (page: Page) => { await page.goto('/'); await expect(page.locator('body')).toHaveClass(/loaded/); await frames(page); };
const mode = (page: Page) => expect.poll(async () => (await state(page)).mode);
const tap = async (page: Page, key: string) => { await page.keyboard.press(key, { delay: 60 }); await frames(page); };
const music = (page: Page) => page.evaluate(() => (window as any).__ROTBOX__.music as { files: string[]; failed: string[]; decoded: Record<string, number>; playing: Record<string, { fade: number; position: number; cutoff: number }> });
/** The only track that plays, null while there is none or a crossfade is running */
const track = (page: Page) => expect.poll(async () => { const all = Object.keys((await music(page)).playing); return all.length === 1 ? all[0] : null; }, { timeout: 15_000 });
const row = (page: Page, text: string | RegExp) => page.locator('#soundList button', { hasText: text });
async function openSound(page: Page): Promise<void> {
  await page.locator('#titleList button', { hasText: 'Settings' }).click();
  await page.locator('#settingsList button', { hasText: 'Sound' }).click();
  await mode(page).toBe('sound');
}

test('the sound menu changes both volumes with keys, mouse and controller, and they are remembered', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { (window as any).padCount = 1; });
  await openSound(page);
  await expect(row(page, 'Music')).toContainText('60 %');
  await expect(row(page, 'Effects')).toContainText('80 %');
  await shot(page, 'sound');
  await tap(page, 'ArrowLeft');
  await expect(row(page, 'Music')).toContainText('50 %');
  await press(page, 0, 13); await press(page, 0, 15); await press(page, 0, 15); await press(page, 0, 15);
  await expect(row(page, 'Effects')).toContainText('100 %'); // and no further
  await row(page, 'Effects').click();
  await expect(row(page, 'Effects')).toContainText('0 %');
  await tap(page, 'KeyM');
  await expect(row(page, 'Sound')).toContainText('off');
  await tap(page, 'Escape');
  await mode(page).toBe('settings');
  await expect(page.locator('#settingsList .cur')).toHaveText('Sound');

  await open(page);
  await openSound(page);
  await expect(page.locator('#soundList button')).toHaveText([/50 %/, /\D0 %/, /off/, 'Back']);
});

test('the tracks load and decode, follow the game and go on where they were', async ({ page }) => {
  await open(page);
  await page.locator('#titleList [data-i="0"]').click();
  await track(page).toBe('menu');
  await expect.poll(async () => (await music(page)).files.length).toBe(3);
  await page.locator('#setupList [data-i="0"]').click();
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.god = true; });
  await track(page).toBe('wave');
  await expect.poll(async () => (await music(page)).playing.wave!.cutoff).toBeGreaterThan(1000);
  await tap(page, 'Escape');
  await expect.poll(async () => (await music(page)).playing.wave!.cutoff).toBeLessThan(500);
  await tap(page, 'Escape');
  await expect.poll(async () => (await music(page)).playing.wave!.position).toBeGreaterThan(3);
  await page.evaluate(() => { const s = (window as any).__ROTBOX__.sim; s.wave = 4; s.openShop(); });
  await track(page).toBe('menu');
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.startWave(); });
  await track(page).toBe('boss');
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.openShop(); });
  await track(page).toBe('menu');
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.startWave(); });
  await track(page).toBe('wave');
  const now = await music(page);
  expect(now.playing.wave!.position).toBeGreaterThan(4);
  expect(now.failed).toEqual([]);
  expect(Object.keys(now.decoded).length).toBeLessThanOrEqual(2);
});

test('the game starts without waiting for the music, and plays without it', async ({ page }) => {
  let ask = 0;
  await page.route(/\.ogg/, async (route) => { ask++; await route.abort(); });
  await open(page);
  await page.locator('#titleList [data-i="0"]').click();
  await page.locator('#setupList [data-i="0"]').click();
  await mode(page).toBe('game');
  await expect.poll(() => ask).toBe(3);
  const { time } = await state(page);
  await expect.poll(async () => (await state(page)).time).toBeGreaterThan(time);
  expect((await music(page)).playing).toEqual({});
});
