import { describe, expect, it, vi } from 'vitest';
import { AutoAim } from '../../src/sim/autoaim';
import { Z_WALKER } from '../../src/sim/content';
import { BTN_ABILITY2, BTN_PRIMARY, Sim, type PlayerInput } from '../../src/sim/sim';
import { Fingers, STICK, follow, push } from '../../src/touchfingers';
import { DEFAULT_TOUCH, OPACITIES, PARTS, SIZES, THUMBS, circleOf, isWalkArea, placeAt, readTouch, resized, unitOf, type Frame, type TouchSettings } from '../../src/touchlayout';

vi.stubGlobal('location', { search: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('document', { documentElement: {}, querySelectorAll: () => [], body: { classList: { toggle: () => {} } } });
vi.stubGlobal('matchMedia', () => ({ matches: true }));
vi.stubGlobal('addEventListener', () => {});
vi.stubGlobal('navigator', { maxTouchPoints: 5 });
const { Touch } = await import('../../src/touch');

const frame = (w: number, h: number, inset = 0): Frame => ({ w, h, left: inset, right: inset, top: 0, bottom: inset / 2 });
const FRAMES = [frame(844, 390, 47), frame(667, 375), frame(932, 430, 59), frame(1180, 820), frame(568, 320), frame(390, 844), frame(360, 640)];

describe('Sticks', () => {
  it('ignore a trembling finger, get faster and never exceed full speed', () => {
    const at = (x: number, y = 0, unit = 1) => push({ x: 100, y: 100 }, { x: 100 + x, y: 100 + y }, unit);
    expect(at(STICK.still - 1)).toEqual([0, 0]);
    expect(at(20)[0]).toBeGreaterThan(0.2);
    expect(at(20)[0]).toBeLessThan(0.8);
    expect(at(STICK.radius)).toEqual([1, 0]);
    expect(Math.hypot(...at(-300, 300))).toBeCloseTo(1);
    expect(at(40, 0, 2)[0]).toBeLessThan(at(40)[0]); // larger buttons, longer ways
  });
  it('follow the finger, so that turning back works right away', () => {
    expect(follow({ x: 0, y: 0 }, { x: 30, y: 0 }, 56)).toEqual({ x: 0, y: 0 });
    expect(follow({ x: 0, y: 0 }, { x: 156, y: 0 }, 56)).toEqual({ x: 100, y: 0 });
    const f = new Fingers();
    f.press(1, 'walk', 100, 100);
    f.move(1, 400, 100);
    expect(f.walk()[0]).toBeCloseTo(1);
    f.move(1, 300, 100);
    expect(f.walk()[0]).toBeCloseTo(-1);
  });
});

describe('Fingers', () => {
  it('walk and aim at the same time, only one of them walks', () => {
    const f = new Fingers();
    expect(f.press(1, 'walk', 100, 200)).toBe(true);
    expect(f.press(2, 'walk', 150, 200)).toBe(false);
    f.press(3, 'fire', 700, 300);
    expect(f.aim(0)).toBeNull();
    f.move(1, 100, 100); f.move(3, 650, 300); f.move(2, 0, 0);
    expect(f.walk()[1]).toBeCloseTo(-1);
    expect(f.aim(0)).toEqual({ x: -1, y: 0 });
    expect(f.buttons()).toBe(BTN_PRIMARY);
  });
  it('the last direction stays in the middle, the finger that came last aims', () => {
    const f = new Fingers();
    f.press(1, 'fire', 0, 0); f.move(1, 30, 0); f.move(1, 1, 0);
    expect(f.aim(0)).toEqual({ x: 1, y: 0 });
    f.press(2, 'ability2', 500, 0);
    expect(f.aim(0)).toEqual({ x: 1, y: 0 });
    f.move(2, 500, 40);
    expect(f.aim(0)).toEqual({ x: 0, y: 1 });
    // The grenade flies in the step in which its button is up, although another finger aims somewhere else
    f.lift(2, 1000);
    f.passed(BTN_PRIMARY | BTN_ABILITY2);
    expect(f.aim(5000)).toEqual({ x: 0, y: 1 });
    f.passed(BTN_PRIMARY);
    expect(f.aim(1001)).toEqual({ x: 1, y: 0 });
  });
  it('two fire buttons are one: letting go of the second changes nothing', () => {
    const f = new Fingers();
    f.press(1, 'fire', 0, 0); f.move(1, 30, 0);
    f.press(2, 'fire2', 50, 0); f.move(2, 50, 30);
    f.lift(2, 0);
    expect(f.buttons()).toBe(BTN_PRIMARY);
    expect(f.aim(1)).toEqual({ x: 1, y: 0 });
  });
  it('a tap between two frames counts, and after clearing nothing is left', () => {
    const f = new Fingers();
    f.press(1, 'fire', 0, 0); f.lift(1, 5);
    expect(f.buttons()).toBe(BTN_PRIMARY);
    expect(f.buttons()).toBe(0);
    f.press(1, 'fire', 0, 0); f.move(1, 50, 0); f.press(2, 'walk', 0, 0); f.move(2, 50, 0);
    f.clear();
    f.move(1, 90, 0);
    expect([f.buttons(), f.aim(0), f.walk()]).toEqual([0, null, [0, 0]]);
  });
});

describe('The device', () => {
  const sim = () => { const s = new Sim(3, 1); s.toSpawn = 0; s.god = true; s.players[0]!.face = 0; return s; };
  const seen = () => true;
  /** One frame with one step */
  const step = (d: InstanceType<typeof Touch>, s: Sim, help = true): PlayerInput => {
    d.poll();
    const own = d.consume(), input = help ? d.assist(s, 0, own, seen) : own;
    s.step([input]);
    return input;
  };
  it('the direction is still there in the step in which the button is up', () => {
    const d = new Touch(), s = sim();
    d.fingers.press(1, 'ability2', 0, 0); d.fingers.move(1, 0, 40);
    for (let i = 0; i < 5; i++) expect(step(d, s)).toMatchObject({ buttons: BTN_ABILITY2, ax: 0, ay: 1 });
    d.fingers.lift(1, -1e6); // long ago
    const inputs = [step(d, s), step(d, s), step(d, s)], up = inputs.find((i) => !i.buttons)!;
    expect(up).toMatchObject({ ax: 0, ay: 1 });
    expect(inputs.at(-1)!.ax).toBeUndefined();
  });
  it('holding fire turns to the nearest zombie, dragging wins, without help nothing turns', () => {
    for (const [help, dragged, cos] of [[true, false, -1], [true, true, 0], [false, false, 1]] as const) {
      const d = new Touch(), s = sim(), p = s.players[0]!;
      s.spawnZombie(Z_WALKER, p.x - 300, p.y, 0);
      d.fingers.press(1, 'fire', 0, 0);
      if (dragged) d.fingers.move(1, 0, 40);
      for (let i = 0; i < 90; i++) step(d, s, help);
      expect(Math.cos(p.face), `${help} ${dragged}`).toBeCloseTo(cos, 1);
    }
  });
  it('without fire nobody is turned', () => {
    const d = new Touch(), s = sim(), p = s.players[0]!;
    s.spawnZombie(Z_WALKER, p.x - 300, p.y, 0);
    for (let i = 0; i < 90; i++) step(d, s);
    expect(p.face).toBe(0);
  });
  it('hush lets go of everything', () => {
    const d = new Touch(), s = sim();
    d.fingers.press(1, 'fire', 0, 0); d.fingers.press(2, 'walk', 0, 0); d.fingers.move(2, 50, 0);
    step(d, s);
    d.hush();
    expect(step(d, s)).toEqual({ mx: 0, my: 0, buttons: 0 });
  });
});

describe('The aiming help', () => {
  const held: PlayerInput = { mx: 0, my: 0, buttons: BTN_PRIMARY };
  const turn = (s: Sim, aim: AutoAim) => { s.players[0]!.face = 0; for (let i = 0; i < 90; i++) aim.apply(s, 0, held, false); return aim.apply(s, 0, held, false).ax; };
  it('never turns towards other players', () => {
    const s = new Sim(3, 2, { mode: 'arena', rounds: 3 }), [a, b] = s.players;
    b!.x = a!.x - 60; b!.y = a!.y;
    expect(turn(s, new AutoAim())).toBeDefined(); // the scripted ones do
    expect(turn(s, new AutoAim({ onlyZombies: true }))).toBeUndefined();
  });
  it('ignores what is outside of the window', () => {
    const s = new Sim(3, 1), p = s.players[0]!;
    s.spawnZombie(Z_WALKER, p.x - 200, p.y, 0);
    expect(turn(s, new AutoAim({ sees: () => false }))).toBeUndefined();
    expect(turn(s, new AutoAim({ sees: () => true }))).toBeDefined();
  });
});

describe('Places of the buttons', () => {
  const all = (s: TouchSettings, f: Frame) => PARTS.filter((p) => p !== 'fire2' || s.second).map((p) => ({ p, ...circleOf(p, s, f) }));
  it('are inside of every window, large enough and do not overlap, in every size and mirrored', () => {
    for (const f of FRAMES) for (const size of SIZES) for (const mirrored of [false, true]) for (const second of [false, true]) {
      const s = { ...DEFAULT_TOUCH, size, mirrored, second }, list = all(s, f), at = `${f.w} ${size} ${mirrored}`;
      for (const a of list) {
        expect(a.r, at).toBeGreaterThanOrEqual(22);
        expect(a.x - a.r >= f.left - 0.01 && a.x + a.r <= f.w - f.right + 0.01 && a.y - a.r >= -0.01 && a.y + a.r <= f.h - f.bottom + 0.01, `${a.p} ${at}`).toBe(true);
        for (const b of list) if (a.p < b.p) expect(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r, `${a.p} ${b.p} ${at}`).toBeGreaterThan(0);
      }
    }
  });
  it('left-handed is the mirror image, the walking area changes sides', () => {
    const f = frame(844, 390);
    for (const p of THUMBS) expect(circleOf(p, { ...DEFAULT_TOUCH, mirrored: true }, f).x).toBeCloseTo(844 - circleOf(p, DEFAULT_TOUCH, f).x);
    expect([isWalkArea(100, 844, false), isWalkArea(700, 844, false), isWalkArea(100, 844, true), isWalkArea(700, 844, true)]).toEqual([true, false, false, true]);
  });
  it('dragged ones stay under the finger, keep their distance to the edge elsewhere and never leave the window', () => {
    for (const mirrored of [false, true]) {
      const f = frame(844, 390, 40), s: TouchSettings = { ...DEFAULT_TOUCH, mirrored };
      const move = (x: number, y: number) => ({ ...s, places: { fire: placeAt('fire', x, y, s, f) } });
      const c = circleOf('fire', move(700, 120), f);
      expect(c.x).toBeCloseTo(700, 0); expect(c.y).toBeCloseTo(120, 0);
      const wide = frame(1000, 390, 40);
      expect(1000 - circleOf('fire', move(700, 120), wide).x).toBeCloseTo(844 - 700, 0);
      for (const g of FRAMES) for (const [x, y] of [[-500, -500], [9000, 9000], [422, 200]] as const) {
        const e = circleOf('fire', move(x, y), g);
        expect(e.x - e.r >= g.left - 0.01 && e.x + e.r <= g.w - g.right + 0.01 && e.y - e.r >= -0.01 && e.y + e.r <= g.h - g.bottom + 0.01).toBe(true);
      }
    }
  });
  it('sizes have limits', () => {
    let s = DEFAULT_TOUCH;
    for (let i = 0; i < 30; i++) s = { ...s, places: { fire: resized('fire', 1, s) } };
    expect(s.places.fire!.size).toBe(1.8);
    for (let i = 0; i < 30; i++) s = { ...s, places: { fire: resized('fire', -1, s) } };
    expect(s.places.fire!.size).toBe(0.7);
    expect(unitOf({ size: 140 }, frame(1180, 820))).toBeGreaterThan(unitOf({ size: 100 }, frame(1180, 820)));
  });
  it('survive saving, damaged ones fall back', () => {
    const s: TouchSettings = { help: false, size: 120, opacity: OPACITIES[4], second: true, mirrored: true, places: { reload: { side: 'left', x: 30, end: 'top', y: 80, size: 1.3 } } };
    expect(readTouch(JSON.stringify(s))).toEqual(s);
    for (const bad of [null, 'nonsense', '[]', '{"size":7,"help":"x","places":{"fire":{"side":"up","x":1},"stick":null,"other":3}}', '{"places":4}']) expect(readTouch(bad), String(bad)).toEqual(DEFAULT_TOUCH);
  });
});
