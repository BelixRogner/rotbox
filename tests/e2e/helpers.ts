import type { Page } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const state = (page: Page) => page.evaluate(() => {
  const r = (window as any).__ROTBOX__;
  return {
    mode: r.mode as string, wave: r.sim.wave as number, phase: r.sim.phase as string, time: r.sim.time as number, bullets: r.sim.bn as number,
    code: (r.net?.code ?? '') as string, own: (r.net?.own ?? []) as number[], bots: [...(r.net?.bots ?? [])] as number[], correction: (r.net?.correction ?? 0) as number,
    players: r.sim.players.map((p: any) => ({ char: p.char, x: p.x, y: p.y, face: p.face, hp: p.hp, alive: p.alive, gone: p.gone, money: p.money, active: p.active, ready: p.ready, weapons: p.weapons, offers: p.offers.length, abilityCd: [...p.abilityCd] })),
  };
});

/** Four simulated Xbox controllers, driven through window.pads. */
export async function fakePads(page: Page, count = 0): Promise<void> {
  await page.addInitScript((n) => {
    const pads = [0, 1, 2, 3].map((index) => ({
      index, id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    }));
    (window as any).pads = pads;
    (window as any).padCount = n;
    navigator.getGamepads = () => pads.slice(0, (window as any).padCount) as any;
  }, count);
}

/** Until the game has drawn a few frames */
export const frames = (page: Page, n = 4) => page.evaluate((k) => new Promise<void>((done) => { const f = () => (k-- > 0 ? requestAnimationFrame(f) : done()); f(); }), n);
/**
 * Holds a button until the game has drawn a few frames, so slow machines do not miss it. All of it happens inside the
 * page: with a round trip before the release, a busy machine would hold the button long enough to repeat.
 */
export const press = (page: Page, pad: number, button: number): Promise<void> => page.evaluate(async ([p, b]) => {
  const frames = async () => { for (let n = 0; n < 4; n++) await new Promise(requestAnimationFrame); };
  const it = (window as any).pads[p!].buttons[b!];
  it.pressed = true;
  await frames();
  it.pressed = false;
  await frames();
}, [pad, button]);
/** Pulls the plug. The others keep their numbers. */
export async function unplug(page: Page, pad: number): Promise<void> {
  await page.evaluate((i) => {
    (window as any).pads[i].connected = false;
    dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: { index: i } }));
  }, pad);
  await frames(page);
}
export const stick = (page: Page, pad: number, x: number, y: number) =>
  page.evaluate(([p, a, b]) => { (window as any).pads[p!].axes[0] = a; (window as any).pads[p!].axes[1] = b; }, [pad, x, y]);
export const shot = async (page: Page, name: string) => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
