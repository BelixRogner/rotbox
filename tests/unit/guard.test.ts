import { describe, expect, it } from 'vitest';
import { createGuard, stepGuard, type Guard, type GuardState } from '../../src/render/guard';
import { WEAPONS, type WeaponId } from '../../src/sim/content';

const SHIELDS = (Object.keys(WEAPONS) as WeaponId[]).filter((id) => WEAPONS[id].kind === 'shield');
const down: GuardState = { raised: false, bashing: false, broken: false }, up = { ...down, raised: true }, bash = { raised: true, bashing: true, broken: false }, broken = { ...down, broken: true };
const run = (g: Guard, id: WeaponId, s: GuardState, seconds: number) => { for (let t = 0; t < seconds - 1e-9; t += 1 / 240) stepGuard(g, id, s, 1 / 240); };
const worn = (id: WeaponId) => { const g = createGuard(); run(g, id, down, 1); return g; };
const seen = (g: Guard) => [g.x, g.y, g.a * 10, g.size * 10, g.hx, g.hy, g.twist * 10, g.lean];
const apart = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i]!)));

describe('carrying a shield', () => {
  it('is in front almost at once, and afterwards exactly where it was before', () => {
    expect(SHIELDS).toHaveLength(4);
    for (const id of SHIELDS) {
      const g = worn(id), rest = seen(g);
      expect(g.y, id).toBeLessThan(-15);
      run(g, id, up, 0.1);
      expect(g.x, id).toBeGreaterThan(24);
      expect(Math.abs(g.a), id).toBeLessThan(1e-6);
      run(g, id, down, 0.4);
      expect(apart(seen(g), rest), id).toBeLessThan(1e-9);
      run(g, id, bash, 0.18);
      run(g, id, down, 0.5);
      expect(apart(seen(g), rest), `${id} after a bash`).toBeLessThan(1e-9);
    }
  });

  it('is pushed out by a bash and gives way to a hit', () => {
    for (const id of SHIELDS) {
      const g = worn(id);
      run(g, id, up, 0.3);
      const { x } = g;
      g.hit = 0;
      run(g, id, up, 0.04);
      expect(g.x, id).toBeLessThan(x - 2);
      run(g, id, up, 0.2);
      expect(g.x, id).toBeCloseTo(x);
      run(g, id, bash, 0.1);
      expect(g.x, id).toBeGreaterThan(x + 5);
    }
  });

  it('never jumps, whatever happens in between', () => {
    const states = [down, up, bash, broken];
    for (const id of SHIELDS) {
      const g = worn(id), dt = 1 / 2000;
      let last = seen(g);
      for (let i = 0; i < 6000; i++) {
        if (i % 701 === 0) g.hit = 0;
        stepGuard(g, id, states[Math.floor(i / 90) * 7 % 4]!, dt);
        const now = seen(g);
        expect(apart(now, last), `${id} at ${i}`).toBeLessThan(i % 701 === 0 ? 3 : 2);
        last = now;
      }
    }
  });

  it('stands still while the game is paused', () => {
    const g = worn('kite');
    run(g, 'kite', up, 0.03);
    const before = seen(g);
    stepGuard(g, 'kite', up, 0);
    expect(seen(g)).toEqual(before);
  });
});
