import { expect, test, type Page } from '@playwright/test';
import { fakePads, frames, press, state } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
test.describe.configure({ mode: 'parallel' });
let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await fakePads(page);
});
test.afterEach(() => expect(errors).toEqual([]));

const mode = (page: Page) => expect.poll(async () => (await state(page)).mode);
const tap = async (page: Page, key: string) => { await page.keyboard.press(key, { delay: 60 }); await frames(page); };
const open = async (page: Page, path = '/') => { await page.goto(path); await expect(page.locator('body')).toHaveClass(/loaded/); await frames(page); };
interface Playing { fade: number; position: number; cutoff: number; level: number }
const music = (page: Page) => page.evaluate(() => (window as any).__ROTBOX__.music.playing as Record<string, Playing>);
/** The pieces that take turns in the menu */
const PIECES = ['crowd-hammer', 'clean-soul', 'groove-grove'];
const piece = async (page: Page) => Object.entries(await music(page)).find(([id]) => PIECES.includes(id))?.[1];
const tracks = (page: Page) => expect.poll(async () => Object.keys(await music(page)).map((id) => (PIECES.includes(id) ? 'menu' : id)).sort().join(), { timeout: 15_000 });
const lab = (page: Page) => page.evaluate(() => { const s = (window as any).__ROTBOX__.soundlab; return { ...s, loudest: Number.isFinite(s.loudest) ? s.loudest : -999 } as { picked: string | null; track: string | null; fight: string | null; series: boolean; loudest: number; busy: number }; });
const loudest = (page: Page) => expect.poll(async () => (await lab(page)).loudest, { timeout: 10_000 });
const at = (page: Page, what: string) => page.locator(`#soundlab ${what}`);
async function fromSettings(page: Page): Promise<void> {
  await page.locator('#titleList button', { hasText: 'Settings' }).click();
  await page.locator('#settingsList button', { hasText: 'Sound' }).click();
  await page.locator('#soundList button', { hasText: 'Sound lab' }).click();
  await mode(page).toBe('soundlab');
}

test('opens from the settings and is silent until something is played, then the music of the menu goes on', async ({ page }) => {
  await open(page);
  await page.locator('#title h1').click();
  await tracks(page).toBe('menu');
  await expect.poll(async () => (await piece(page))!.position).toBeGreaterThan(2);
  await fromSettings(page);
  await tracks(page).toBe('');
  await page.waitForTimeout(400);
  expect((await lab(page)).loudest).toBe(-999);

  await at(page, '[data-a=track][data-v=boss]').click();
  await tracks(page).toBe('boss');
  await loudest(page).toBeGreaterThan(-50);
  await expect(at(page, '.numbers')).toContainText('dB');
  // To the seam and over it
  await at(page, '[data-a=seam][data-v=boss]').click();
  await expect.poll(async () => (await music(page)).boss!.position).toBeGreaterThan(139);
  await expect.poll(async () => (await music(page)).boss!.position, { timeout: 10_000 }).toBeLessThan(5);
  // Anywhere with the bar
  const bar = (await at(page, '[data-slide=boss]').boundingBox())!;
  await page.mouse.click(bar.x + bar.width / 2, bar.y + bar.height / 2);
  await expect.poll(async () => Math.round((await music(page)).boss!.position / 10)).toBe(7);
  await at(page, '[data-a=muffled]').click();
  await expect.poll(async () => (await music(page)).boss!.cutoff).toBeLessThan(500);
  // The other one fades in while this one fades out
  await at(page, '[data-a=track][data-v=wave]').click();
  await tracks(page).toBe('boss,wave');
  await tracks(page).toBe('wave');
  await tap(page, 'Escape');
  await mode(page).toBe('sound');
  await expect(page.locator('#soundList .cur')).toHaveText('Sound lab');
  await tracks(page).toBe('menu');
  const after = (await piece(page))!;
  expect(after.position).toBeGreaterThan(2); // where it was, not from the beginning
  expect(after.position).toBeLessThan(20);
  expect(after.cutoff).toBeGreaterThan(10_000);
});

test('opens from the lab, effects sound once, from afar and in a series, and leads back to the game', async ({ page }) => {
  await open(page, '/?lab=survivor');
  await mode(page).toBe('game');
  const button = page.locator('#lab [data-a=soundlab]');
  await button.click();
  await mode(page).toBe('soundlab');
  const { time } = await state(page);
  await at(page, 'nav [data-v=weapon]').click();
  const shotgun = at(page, '[data-v="shot:shotgun"]');
  // The first time it may still have to be drawn
  await expect(async () => { await shotgun.click(); await expect.poll(async () => (await lab(page)).loudest, { timeout: 1000 }).toBeGreaterThan(-40); }).toPass();
  await expect(at(page, '.picked h3')).toHaveText('Shotgun, Shot');
  await page.waitForTimeout(700);
  await shotgun.click();
  await page.waitForTimeout(500);
  const near = (await lab(page)).loudest;
  await at(page, '[data-a=place][data-v=far]').click();
  await page.waitForTimeout(3200);
  await at(page, '[data-a=again]').click();
  await page.waitForTimeout(500);
  expect((await lab(page)).loudest).toBeLessThan(near - 3);

  await at(page, '[data-a=place][data-v=near]').click();
  await at(page, '[data-a=series]').click();
  await at(page, '[data-v="shot:smg"]').click();
  await expect(at(page, '.how small')).toHaveText('11.8 per second');
  await expect.poll(async () => (await lab(page)).busy).toBeGreaterThan(0);
  await page.waitForTimeout(1500); // one shot alone would be over long ago
  await expect.poll(async () => (await lab(page)).busy).toBeGreaterThan(0);
  await at(page, '[data-v="shot:smg"]').click();
  await frames(page);
  expect((await lab(page)).series).toBe(false);
  await expect.poll(async () => (await lab(page)).busy).toBe(0);

  expect((await state(page)).time).toBe(time); // the game has stood still
  await page.locator('#close').click();
  await mode(page).toBe('game');
  await expect(button).toBeVisible();
  await expect.poll(async () => (await state(page)).time).toBeGreaterThan(time);
  await tracks(page).toBe('menu');
  // Nothing measures any more, and effects of the game are heard again
  expect((await lab(page)).loudest).toBe(-999);
  await page.locator('#lab [data-a=amount][data-v="1"]').click();
  await expect.poll(async () => (await lab(page)).busy).toBeGreaterThan(0);
});

test('the fight plays with its music, sound that is off is explained, verdicts are kept and copied', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (s: string) => { (window as any).copied = s; } } }));
  await open(page);
  await fromSettings(page);
  await at(page, 'nav [data-v=fight]').click();
  await at(page, '[data-a=fight][data-v=boss]').click();
  await tracks(page).toBe('boss');
  await expect.poll(async () => (await lab(page)).busy, { timeout: 15_000 }).toBeGreaterThan(2);
  await at(page, '[data-a=up]').click();
  await at(page, 'input').fill('Boss too quiet');
  await at(page, 'input').press('Escape'); // leaves the field and not the screen
  await frames(page);
  await mode(page).toBe('soundlab');
  await at(page, '[data-a=fight][data-v=boss]').click();
  await tracks(page).toBe('');

  await at(page, 'nav [data-v=ability]').click();
  await expect(at(page, '[data-v="clone:again"]')).toHaveText('Shadow ClonePressed again');
  await at(page, '[data-v="clone:again"]').click();
  await at(page, '[data-a=down]').click();
  await at(page, '[data-a=copy]').click();
  expect(await page.evaluate(() => (window as any).copied)).toBe('Rotbox sound verdicts (music 60 %, effects 80 %)\n\nFight:\n+ A wave with The Box [boss]: Boss too quiet\n\nAbilities:\n− Shadow Clone, Pressed again [clone:again]');

  await expect(at(page, '.levels .bad')).toBeHidden();
  await at(page, '[data-a=sound]').click();
  await expect(at(page, '.levels .bad')).toContainText('switched off');
  await at(page, '[data-a=sound]').click();
  const bar = (await at(page, '[data-slide=effects]').boundingBox())!;
  await page.mouse.click(bar.x + 2, bar.y + bar.height / 2);
  await expect(at(page, '.levels .bad')).toContainText('effects are at 0 %');
  await page.locator('#close').click();
  await expect(page.locator('#soundList button', { hasText: 'Effects' })).toContainText(/\D0 %/);

  await open(page);
  await fromSettings(page);
  await expect(at(page, '[data-a=copy]')).toHaveText('Copy verdicts (2)');
  await at(page, 'nav [data-v=ability]').click();
  await expect(at(page, '[data-v="clone:again"] .mark svg')).toHaveCount(1);
});

test('fingers: everything is large enough, a slider follows sideways, and a phone on its side has room', async ({ browser }) => {
  const page = await (await browser.newContext({ hasTouch: true, viewport: { width: 844, height: 390 } })).newPage();
  await open(page);
  await page.locator('#titleList button', { hasText: 'Settings' }).tap();
  await page.locator('#settingsList button', { hasText: 'Sound' }).tap();
  await page.locator('#soundList button', { hasText: 'Sound lab' }).tap();
  await mode(page).toBe('soundlab');
  for (const [width, height] of [[844, 390], [390, 844], [640, 360]] as const) {
    await page.setViewportSize({ width, height });
    for (const section of ['music', 'weapon']) {
      await at(page, `nav [data-v=${section}]`).tap();
      await at(page, '.entries [data-a]').first().tap();
      await frames(page);
      const bad = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#soundlab button, #soundlab input')].filter((e) => e.checkVisibility()).flatMap((e) => {
        const r = e.getBoundingClientRect(), wide = e.scrollWidth > e.clientWidth + 1;
        return r.height < 43.5 || r.width < 43.5 || r.left < 0 || r.right > innerWidth || wide ? [`${e.textContent} ${Math.round(r.width)} x ${Math.round(r.height)}${wide ? ' too narrow for its text' : ''}`] : [];
      }));
      expect.soft(bad, `${section} at ${width} x ${height}`).toEqual([]);
      const room = await page.evaluate(() => [...document.querySelectorAll('#soundlab .entries, #soundlab .cards')].map((e) => e.clientHeight));
      expect.soft(Math.min(...room), `${width} x ${height}`).toBeGreaterThan(200);
    }
  }
  await page.context().close();
});

test('a controller leaves with back and nothing goes on playing', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { (window as any).padCount = 1; });
  await fromSettings(page);
  await at(page, 'nav [data-v=fight]').click();
  await at(page, '[data-a=fight][data-v=wave]').click();
  await tracks(page).toBe('wave');
  await press(page, 0, 1);
  await mode(page).toBe('sound');
  expect((await lab(page)).fight).toBeNull();
  await tracks(page).toBe('menu');
});
