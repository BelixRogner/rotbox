import { describe, expect, it } from 'vitest';
import { decodeSnapshot, encodeSnapshot, Writer } from '../../src/net/protocol';
import { FURY, LATE, Z_WALKER, furyStart, priceScale, waveCount, waveFury, zombieDamageScale, zombieHpScale } from '../../src/sim/content';
import { openLab } from '../../src/sim/lab';
import { Sim, TICK } from '../../src/sim/sim';

/** One walker far from the player, who runs from it for a number of seconds */
function chase(at: number, seconds: number): { gap: number; events: string[]; s: Sim } {
  const s = new Sim(1, 1), p = s.players[0]!;
  s.map.solid.fill(0);
  s.barrels = [];
  s.toSpawn = 0;
  s.internals = { ...s.internals, phaseT: at };
  Object.assign(p, { x: 700, y: 800 });
  s.spawnZombie(Z_WALKER, 300, 800, 0);
  const events: string[] = [];
  for (let t = 0; t < seconds / TICK; t++) {
    s.events = [];
    s.step([{ mx: 1, my: 0, buttons: 0 }]);
    events.push(...s.events.map((e) => e.t));
  }
  return { gap: p.x - s.zx[0]!, events, s };
}

describe('Long waves', () => {
  it('zombies cannot catch a running player at first, but do when the wave takes too long', () => {
    expect(chase(0, 3).gap).toBeGreaterThan(700);
    expect(chase(furyStart(1) + FURY.rise, 3).gap).toBeLessThan(400);
  });

  it('are announced once', () => {
    const { events, s } = chase(furyStart(1) - 1, 3);
    expect(events.filter((t) => t === 'fury')).toHaveLength(1);
    const snap = decodeSnapshot(encodeSnapshot(new Writer(), s, { frame: 1, ack: 0, shopLeft: 0, area: { l: 0, r: 9999, t: 0, b: 9999 }, bots: new Set(), events: [{ t: 'fury' }], own: new Set() }).slice());
    expect(snap.events).toEqual([{ t: 'fury' }]);
  });

  it('take longer with a boss, and never come in the lab', () => {
    expect(furyStart(5)).toBeGreaterThan(furyStart(6));
    expect([waveFury(1, furyStart(1)), waveFury(1, furyStart(1) + FURY.rise / 2), waveFury(1, 9999)]).toEqual([0, 0.5, 1]);
    const s = new Sim(1, 1);
    openLab(s);
    for (let t = 0; t < (furyStart(1) + 5) / TICK; t++) { s.events = []; s.step([{ mx: 0, my: 0, buttons: 0 }]); expect(s.events.some((e) => e.t === 'fury')).toBe(false); }
  });
});

describe('Late waves', () => {
  it('leave everything up to the first boss as it was', () => {
    for (let w = 1; w <= LATE.from; w++) {
      expect(zombieHpScale(w)).toBeCloseTo(1 + 0.09 * (w - 1) + 0.011 * (w - 1) ** 2);
      expect(zombieDamageScale(w)).toBeCloseTo(1 + 0.05 * (w - 1));
      expect(priceScale(w)).toBeCloseTo(1 + 0.075 * (w - 1));
    }
  });

  it('do not let the income run away from the prices', () => {
    const worth = (w: number) => waveCount(w, 1) / priceScale(w);
    // Before, a wave paid for ten times as much in the end as the first shop
    for (let w = 10; w <= 30; w++) expect(worth(w) / worth(LATE.from), `wave ${w}`).toBeLessThan(2);
  });
});
