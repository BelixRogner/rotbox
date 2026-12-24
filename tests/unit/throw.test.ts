import { describe, expect, it } from 'vitest';
import { decodeSnapshot, encodeSnapshot, Writer } from '../../src/net/protocol';
import { THROW, throwDistance, throwStrength } from '../../src/sim/content';
import { loadSim, saveSim } from '../../src/sim/save';
import { BTN_ABILITY2, BTN_RELOAD, Sim, TICK, type PlayerInput } from '../../src/sim/sim';

const press = (buttons: number): PlayerInput => ({ mx: 0, my: 0, ax: 1, ay: 0, buttons });
const HOLD = Math.round(THROW.full / TICK);

/** Empty arena, the grenade is the second ability */
function arena(): Sim {
  const s = new Sim(1, 1);
  s.map.solid.fill(0);
  s.barrels = [];
  s.toSpawn = 1e6;
  (s as unknown as { spawnStep: () => void }).spawnStep = () => {};
  run(s, 1);
  return s;
}
function run(s: Sim, n: number, buttons = 0): void {
  for (let t = 0; t < n; t++) s.step([press(buttons)]);
}
/** How far the grenade is away when it explodes */
function thrown(ticks: number): number {
  const s = arena(), from = s.players[0]!.x;
  run(s, ticks, BTN_ABILITY2);
  expect(s.grenades).toHaveLength(0);
  run(s, 1);
  expect(s.grenades).toHaveLength(1);
  const g = s.grenades[0]!;
  while (s.grenades.length) run(s, 1);
  return g.x - from;
}

describe('Throwing a grenade', () => {
  it('a tap throws it close, holding the key throws it further, up to a limit', () => {
    const tap = thrown(1), half = thrown(HOLD / 2), full = thrown(HOLD + 1);
    expect(tap).toBeCloseTo(throwDistance(0), 0);
    expect(half).toBeGreaterThan(tap + 100);
    expect(full).toBeGreaterThan(half + 100);
    expect(full).toBeCloseTo(throwDistance(1), 0);
    expect(thrown(HOLD * 3)).toBeCloseTo(full);
    expect(throwDistance(throwStrength(300))).toBeCloseTo(300);
  });

  it('the cooldown starts with the throw, and nothing is prepared during it', () => {
    const s = arena(), p = s.players[0]!;
    run(s, 20, BTN_ABILITY2);
    expect([p.abilityCd[1], p.windup > 0]).toEqual([0, true]);
    run(s, 1);
    expect([p.abilityCd[1] > 0, p.windup]).toEqual([true, 0]);
    run(s, 5, BTN_ABILITY2);
    expect(p.windup).toBe(0);
  });

  it('cancels a reload, which waits until the grenade is gone', () => {
    const s = arena(), p = s.players[0]!;
    p.ammo[0] = 0;
    run(s, 2);
    expect(p.reload).toBeGreaterThan(0);
    run(s, 10, BTN_ABILITY2);
    run(s, 1, BTN_ABILITY2 | BTN_RELOAD);
    expect(p.reload).toBe(0);
    run(s, 2);
    expect(p.reload).toBeGreaterThan(0);
  });

  it('is saved and sent while it is being prepared', () => {
    const s = arena();
    run(s, 20, BTN_ABILITY2);
    const back = loadSim(JSON.parse(JSON.stringify(saveSim(s))))!;
    expect(back.players[0]!.windup).toBe(s.players[0]!.windup);
    s.events = [];
    run(s, 1);
    const sent = s.events.find((e) => e.t === 'ability')!;
    const snap = decodeSnapshot(encodeSnapshot(new Writer(), s, { ack: 0, events: s.events, bots: new Set(), area: { l: 0, r: 9999, t: 0, b: 9999 }, own: new Set() } as unknown as Parameters<typeof encodeSnapshot>[2]).slice());
    expect(snap.events.find((e) => e.t === 'ability')).toMatchObject({ id: 'grenade', strength: expect.closeTo((sent as { strength: number }).strength, 2) });
  });
});
