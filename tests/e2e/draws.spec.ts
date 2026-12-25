/**
 * The other tests run without a picture of the field, see draws() in helpers.ts. Here everything that exists is drawn once:
 * nothing may break, and there has to be a picture. The window is small, so that it works without a graphics card as well.
 */
import { expect, test, type Page } from '@playwright/test';
import { draws, frames } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
test.use({ viewport: { width: 480, height: 270 } });
test.setTimeout(150_000);
let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
});
test.afterEach(() => expect(errors).toEqual([]));

async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await expect(page.locator('body')).toHaveClass(/loaded/, { timeout: 45_000 });
  await page.addStyleTag({ content: 'body > :not(#stage) { visibility: hidden !important }' });
  await frames(page);
}
/** Kilobytes of the picture without the interface. One single colour needs next to nothing, a real one a lot. */
const picture = async (page: Page) => (await page.screenshot()).length / 1000;

/** Everybody uses everything, with one of each enemy around them */
async function fight(page: Page, half: 0 | 1): Promise<void> {
  await draws(page);
  await open(page, '/?lab=knight&seed=5');
  const { characters, weapons } = await page.evaluate(() => {
    const of = (what: string) => [...new Set([...document.querySelectorAll<HTMLElement>(`#lab [data-a="${what}"]`)].map((b) => b.dataset.v!))];
    document.querySelector<HTMLElement>('#lab [data-a="allWeapons"]')!.click();
    return new Promise<{ characters: string[]; weapons: string[] }>((done) => { setTimeout(() => done({ characters: of('character'), weapons: of('weapon') }), 500); });
  });
  expect(characters.length).toBeGreaterThanOrEqual(13);
  expect(weapons.length).toBeGreaterThanOrEqual(20);
  const mine = characters.filter((_, i) => i % 2 === half), arms = weapons.filter((_, i) => i % 2 === half);
  for (const [n, char] of mine.entries()) {
    await page.evaluate(([c, k]) => {
      document.querySelector<HTMLElement>(`#lab [data-a="character"][data-v="${c}"]`)!.click();
      const s = (window as any).__ROTBOX__.sim, p = s.players[0];
      s.god = true;
      for (let type = 0; type < 6; type++) s.spawnZombie(type, p.x + Math.cos(type + k!) * 110, p.y + Math.sin(type + k!) * 110, 0);
    }, [char, n] as const);
    await frames(page, 2);
    for (const key of ['KeyJ', 'KeyK', 'KeyE', 'KeyQ']) { await page.keyboard.down(key); await frames(page, 3); await page.keyboard.up(key); }
    expect(await picture(page), char).toBeGreaterThan(30);
    expect(errors, char).toEqual([]);
  }
  for (const id of arms) {
    await page.evaluate((w) => document.querySelector<HTMLElement>(`#lab [data-a="weapon"][data-v="${w}"]`)!.click(), id);
    await page.keyboard.down('KeyJ'); await frames(page, 3); await page.keyboard.up('KeyJ');
    expect(errors, id).toEqual([]);
  }
}
test('characters, abilities, weapons and enemies are drawn, first half', ({ page }) => fight(page, 0));
test('characters, abilities, weapons and enemies are drawn, second half', ({ page }) => fight(page, 1));

test('the picture is still there after the window and the graphics settings have changed', async ({ page }) => {
  await draws(page);
  await open(page, '/?bot=1&seed=5');
  expect(await picture(page)).toBeGreaterThan(30);
  await page.setViewportSize({ width: 400, height: 300 });
  await frames(page);
  expect(await picture(page)).toBeGreaterThan(30);
  await page.evaluate(() => localStorage.setItem('rotbox.graphics', JSON.stringify({ fps: 0, resolution: 50, effects: 'low' })));
  await open(page, '/?bot=1&seed=5');
  expect(await picture(page)).toBeGreaterThan(20);
});

test('other tests do not wait for a picture', async ({ page }) => {
  test.skip(!!process.env.SHOTS || !!process.env.ROTBOX_URL, 'then everything is drawn');
  await open(page, '/?bot=1&seed=5');
  expect(await picture(page)).toBeLessThan(5);
});
