import { expect, test, type Page } from '@playwright/test';
import { fakePads, frames, press, shot, state } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await fakePads(page);
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/loaded/);
});
test.afterEach(() => expect(errors).toEqual([]));

const mode = (page: Page) => expect.poll(async () => (await state(page)).mode);
const tap = async (page: Page, key: string) => { await page.keyboard.press(key, { delay: 60 }); await frames(page); };
const settings = (page: Page, text: string | RegExp) => page.locator('#settingsList button', { hasText: text });
const row = (page: Page, text: string) => page.locator('#controlsList button', { hasText: text });
/** Starts with a click, that means keyboard + mouse */
async function start(page: Page): Promise<void> {
  await page.locator('#titleList [data-i="0"]').click();
  await page.locator('#setupList [data-i="0"]').click();
  await mode(page).toBe('game');
  await page.evaluate(() => { (window as any).__ROTBOX__.sim.god = true; });
  await frames(page);
}
async function openSettings(page: Page): Promise<void> {
  await tap(page, 'Escape');
  await page.locator('#pauseList button', { hasText: 'Settings' }).click();
  await mode(page).toBe('settings');
}

test('change a key in the middle of a game: it works at once, is shown and remembered', async ({ page }) => {
  await start(page);
  await openSettings(page);
  await shot(page, 'settings');
  const time = (await state(page)).time;
  await settings(page, 'Change keys').click();
  await mode(page).toBe('controls');
  await row(page, 'Ability 1').click();
  await expect(row(page, 'Ability 1')).toContainText('press a key');
  await shot(page, 'controls');
  await tap(page, 'Control'); // not possible, keeps waiting
  await expect(row(page, 'Ability 1')).toContainText('press a key');
  await tap(page, 'ShiftLeft');
  await expect(row(page, 'Ability 1')).toContainText('Shift');
  // F is the key for fullscreen, unless somebody plays with it
  await row(page, 'Primary weapon').click();
  await tap(page, 'KeyF');
  await expect(row(page, 'Primary weapon')).toContainText('F');
  expect((await state(page)).time).toBe(time);

  await tap(page, 'Escape'); await mode(page).toBe('settings');
  await tap(page, 'Escape'); await mode(page).toBe('pause');
  await tap(page, 'Escape'); await mode(page).toBe('game');
  await expect(page.locator('#players')).toContainText('Shift');
  await page.keyboard.down('KeyF');
  await expect.poll(async () => (await state(page)).bullets).toBeGreaterThan(0);
  await page.keyboard.up('KeyF');
  expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(true);
  await tap(page, 'ShiftLeft');
  await expect.poll(async () => (await state(page)).players[0].abilityCd[0]).toBeGreaterThan(0);

  await page.reload();
  await expect(page.locator('body')).toHaveClass(/loaded/);
  await mode(page).toBe('pause');
  await page.locator('#pauseList button', { hasText: 'Settings' }).click();
  await settings(page, 'Change keys').click();
  await expect(row(page, 'Ability 1')).toContainText('Shift');
  await row(page, 'Reset these keys').click();
  await expect(row(page, 'Ability 1')).toContainText('Q');
});

test('only the keyboard: pick a line with Enter, cancel with Escape, swap two keys', async ({ page }) => {
  await start(page);
  await tap(page, 'Escape');
  await tap(page, 'ArrowDown'); await tap(page, 'Enter');
  await mode(page).toBe('settings');
  await tap(page, 'ArrowDown'); await tap(page, 'Enter');
  await mode(page).toBe('controls');
  await tap(page, 'ArrowDown'); await tap(page, 'Enter');
  await expect(row(page, 'Walk up')).toContainText('press a key');
  await tap(page, 'Escape');
  await mode(page).toBe('controls');
  await expect(row(page, 'Walk up')).toContainText('W');
  await tap(page, 'Enter');
  await tap(page, 'KeyS');
  await expect(row(page, 'Walk up')).toContainText('S');
  await expect(row(page, 'Walk down')).toContainText('W');
  await expect(page.locator('#controlsList .cur')).toContainText('Walk up'); // the key did not move the menu
});

test('mouse buttons can be used, the click does nothing else', async ({ page }) => {
  await start(page);
  await openSettings(page);
  await settings(page, 'Change keys').click();
  await row(page, 'Reload').click();
  await row(page, 'Back').click();
  await mode(page).toBe('controls');
  await expect(row(page, 'Reload')).toContainText('Mouse L');
  await expect(row(page, 'Primary weapon')).toContainText('Space');
});

test('switch to another device in the middle of a game and back', async ({ page }) => {
  await start(page);
  await page.evaluate(() => { (window as any).padCount = 1; });
  await press(page, 0, 1);
  await openSettings(page);
  const device = settings(page, 'Player 1 plays with');
  await expect(device).toContainText('Keyboard + mouse');
  await device.click();
  await expect(device).toContainText('Controller 1');
  await tap(page, 'Escape'); await tap(page, 'Escape');
  await mode(page).toBe('game');
  await expect(page.locator('#players')).toContainText('A');
  await press(page, 0, 1); // B
  await expect.poll(async () => (await state(page)).players[0].abilityCd[0]).toBeGreaterThan(0);

  // Change a button with the controller alone: the press that opens the question is not the answer
  await press(page, 0, 9); await mode(page).toBe('pause');
  await press(page, 0, 13); await press(page, 0, 0); await mode(page).toBe('settings');
  await press(page, 0, 13); await press(page, 0, 0); await mode(page).toBe('controls');
  await expect(row(page, 'Keys for')).toContainText('Controller');
  await press(page, 0, 13); await press(page, 0, 0);
  await expect(row(page, 'Primary weapon')).toContainText('press a button');
  await press(page, 0, 5);
  await expect(row(page, 'Primary weapon')).toContainText('RB');
  await press(page, 0, 1); await mode(page).toBe('settings');

  // The keyboard still works in here and brings the player back to it
  await tap(page, 'ArrowUp');
  await tap(page, 'ArrowRight');
  await expect(device).toContainText('Keyboard');
});

test('two players at one keyboard cannot take keys from each other', async ({ page }) => {
  await tap(page, 'Space');
  await tap(page, 'Numpad1');
  await expect(page.locator('#slots .slot.on')).toHaveCount(2);
  await tap(page, 'Enter'); await mode(page).toBe('setup');
  await tap(page, 'Enter'); await mode(page).toBe('game');
  await openSettings(page);
  // Only controllers are left for them, and there are none. The twin with the mouse is.
  await expect(settings(page, 'Player 2 plays with')).toContainText('Keyboard arrows');
  await settings(page, 'Player 2 plays with').click();
  await expect(settings(page, 'Player 2 plays with')).toContainText('Keyboard arrows');
  await settings(page, 'Change keys').click();
  await row(page, 'Reload').click();
  await tap(page, 'ArrowUp');
  await expect(page.locator('#toasts')).toContainText('already belongs to: Keyboard arrows');
  await expect(row(page, 'Reload')).toContainText('R');
  // One press moves the menu by one entry, not once per player
  await tap(page, 'ArrowUp');
  await expect(page.locator('#controlsList .cur')).toContainText('Ability 2');
});

test('the settings open from the title screen, too', async ({ page }) => {
  await page.locator('#titleList [data-i="5"]').click();
  await mode(page).toBe('settings');
  await settings(page, 'Language').click();
  await expect(page.locator('#settings h2')).toHaveText('Einstellungen');
  await tap(page, 'Escape');
  await mode(page).toBe('title');
  await expect(page.locator('#slots .slot.on')).toHaveCount(0);
});
