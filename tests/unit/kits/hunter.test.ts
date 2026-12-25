import { describe, expect, it } from 'vitest';
import { botInput } from '../../../src/sim/bot';
import { BOW, DOG, DOG_STATE, WEAPONS, Z_BRUTE, Z_WALKER, drawnAt, type WeaponId } from '../../../src/sim/content';
import { loadSim, saveSim } from '../../../src/sim/save';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, BTN_SECONDARY, Sim, type GameEvent, type PlayerInput } from '../../../src/sim/sim';

const IDLE = { mx: 0, my: 0, buttons: 0 };
const hold = (buttons: number): PlayerInput => ({ mx: 0, my: 0, buttons });

/** A wave in which nothing spawns, far from everything solid, aiming to the right */
function arena(char: 'hunter' | 'survivor' = 'hunter'): Sim {
  const s = new Sim(3, 1, { characters: [char] }), p = s.players[0]!;
  for (const a of p.abilities) a.tier = 3; // as strong as its numbers in content.ts say
  s.startWave();
  s.toSpawn = 0;
  s.barrels = [];
  p.x = p.px = 900; p.y = p.py = 700; p.face = 0;
  s.spawnZombie(0, 1e5, 1e5, 0); // keeps the wave going
  s.zstun[0] = 1e9;
  run(s, 1);
  return s;
}
function run(s: Sim, ticks: number, input: PlayerInput = IDLE): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < ticks; i++) { s.events = []; s.step([input]); events.push(...s.events); }
  return events;
}
const shots = (events: GameEvent[]) => events.filter((e) => e.t === 'shot');
const dog = (s: Sim) => s.units.find((u) => u.kind === 'dog');
function zombie(s: Sim, type: number, x: number, y: number, hp = 1e6): number {
  s.spawnZombie(type, x, y, 0);
  const i = s.zn - 1;
  s.zhp[i] = s.zmax[i] = hp;
  return i;
}

describe('bows', () => {
  it('shoot on release, not before', () => {
    const s = arena();
    expect(shots(run(s, 90, hold(BTN_PRIMARY)))).toHaveLength(0);
    expect(s.players[0]!.charge).toBe(1);
    expect(shots(run(s, 2))).toMatchObject([{ weapon: 'bow', draw: 1 }]);
    expect(s.players[0]!.charge).toBe(0);
  });
  it('flash once when fully drawn', () => {
    expect(run(arena(), 90, hold(BTN_PRIMARY)).filter((e) => e.t === 'drawn')).toHaveLength(1);
  });
  it('a tap is a weak arrow, a full draw much stronger', () => {
    const tap = arena(), full = arena();
    run(tap, 1, hold(BTN_PRIMARY));
    expect(shots(run(tap, 1))).toHaveLength(1);
    run(full, 60, hold(BTN_PRIMARY));
    run(full, 1);
    expect(full.bdmg[0]!).toBeGreaterThan(tap.bdmg[0]! * 3);
    expect(full.bvx[0]!).toBeGreaterThan(tap.bvx[0]! * 1.5);
    expect(full.bpierce[0]!).toBeGreaterThan(tap.bpierce[0]!);
    expect(tap.bdmg[0]! / full.bdmg[0]!).toBeLessThan(BOW.damage * 2.5); // apart from crits
  });
  it('a tap right after a shot is not lost', () => {
    const s = arena();
    run(s, 1, hold(BTN_PRIMARY)); run(s, 1);
    run(s, 1, hold(BTN_PRIMARY));
    expect(shots(run(s, 30))).toHaveLength(1);
  });
  it('belong to the weapon: others draw them too, the triple bow as a fan', () => {
    const s = arena('survivor'), p = s.players[0]!;
    p.weapons[0] = { id: 'tribow', tier: 1 };
    run(s, 70, hold(BTN_PRIMARY));
    run(s, 1);
    expect(s.bn).toBe(3);
    const angles = [0, 1, 2].map((i) => Math.atan2(s.bvy[i]!, s.bvx[i]!)).sort((a, b) => a - b);
    expect(angles[2]! - angles[0]!).toBeGreaterThan(0.2);
  });
  it('the crossbow needs no drawing', () => {
    const s = arena();
    s.players[0]!.weapons[0] = { id: 'crossbow', tier: 1 };
    expect(shots(run(s, 30, hold(BTN_PRIMARY)))).toHaveLength(1);
  });
  it('switching to the blade lets the arrow go back into the quiver', () => {
    const s = arena();
    run(s, 30, hold(BTN_PRIMARY));
    expect(shots(run(s, 30, hold(BTN_SECONDARY)))).toHaveLength(0);
    expect(s.players[0]!.charge).toBe(0);
  });
  it('every bow is weaker undrawn', () => {
    for (const id of Object.keys(WEAPONS) as WeaponId[]) expect(drawnAt(WEAPONS[id], 1).damage).toBe(WEAPONS[id].damage);
  });
  it('bots let go', () => {
    const s = arena();
    zombie(s, Z_WALKER, 1200, 700);
    let n = 0;
    for (let i = 0; i < 300; i++) { s.events = []; s.step([botInput(s, 0)]); n += shots(s.events).length; }
    expect(n).toBeGreaterThan(2);
  });
});

describe('dog', () => {
  it('is there from the start of every wave, with full health', () => {
    const s = arena();
    expect(dog(s)).toBeDefined();
    dog(s)!.hp = 1;
    s.startWave();
    expect(dog(s)!.hp).toBe(dog(s)!.max);
    expect(s.units).toHaveLength(1);
  });
  it('comes back a while after dying', () => {
    const s = arena();
    dog(s)!.hp = 0;
    run(s, 2);
    expect(dog(s)).toBeUndefined();
    run(s, DOG.back * 60 + 5);
    expect(dog(s)).toBeDefined();
  });
  it('bites what is near its owner and sits down when nothing is', () => {
    const s = arena();
    run(s, 120);
    expect(dog(s)!.state).toBe(DOG_STATE.sit);
    const i = zombie(s, Z_WALKER, 1010, 700);
    s.zstun[i] = 1e9;
    run(s, 120);
    expect(s.zhp[i]!).toBeLessThan(1e6);
  });
  it('comes back when hurt', () => {
    const s = arena(), d = dog(s)!;
    d.x = 1100; d.hp = d.max * 0.2;
    zombie(s, Z_WALKER, 1130, 700);
    s.zstun[1] = 1e9;
    run(s, 60);
    expect(dog(s)!.state).toBe(DOG_STATE.hurt);
    expect(Math.abs(dog(s)!.x - 900)).toBeLessThan(60);
  });
});

describe('Fetch!', () => {
  const sic = (type: number, tier = 3) => {
    const s = arena();
    s.players[0]!.abilities[1] = { id: 'sic', tier };
    const i = zombie(s, type, 1150, 700);
    run(s, 1, hold(BTN_ABILITY2));
    run(s, 40);
    return { s, i };
  };
  it('holds down the one aimed at and hurts them badly', () => {
    const { s, i } = sic(Z_WALKER);
    expect(dog(s)!.state).toBe(DOG_STATE.hold);
    expect(s.zstun[i]!).toBeGreaterThan(0);
    const x = s.zx[i]!;
    run(s, 40);
    expect(Math.abs(s.zx[i]! - x)).toBeLessThan(10);
    expect(1e6 - s.zhp[i]!).toBeGreaterThan(100);
  });
  it('stuns the big ones only for a while', () => {
    const { s, i } = sic(Z_BRUTE);
    run(s, 60);
    expect(dog(s)!.state).toBe(DOG_STATE.hold);
    expect(s.zstun[i]!).toBeLessThanOrEqual(0);
  });
  it('gets stronger with the tier', () => {
    const a = sic(Z_WALKER, 3), b = sic(Z_WALKER, 5);
    run(a.s, 240); run(b.s, 240);
    expect(1e6 - b.s.zhp[b.i]!).toBeGreaterThan((1e6 - a.s.zhp[a.i]!) * 2);
  });
  it('is not wasted with nobody there', () => {
    const s = arena();
    run(s, 1, hold(BTN_ABILITY2));
    expect(s.players[0]!.abilityCd[1]).toBeLessThan(1);
  });
  it('brings a dog for whoever bought it, which leaves afterwards', () => {
    const s = arena('survivor');
    s.players[0]!.abilities[1] = { id: 'sic', tier: 1 };
    zombie(s, Z_WALKER, 1100, 700);
    run(s, 1, hold(BTN_ABILITY2));
    expect(dog(s)).toBeDefined();
    run(s, 300);
    expect(dog(s)).toBeUndefined();
  });
});

describe('Leap', () => {
  const leap = (tier: number) => {
    const s = arena(), p = s.players[0]!;
    p.abilities[0].tier = tier;
    run(s, 1, { mx: 1, my: 0, buttons: BTN_ABILITY1 });
    expect(p.invuln).toBeGreaterThan(0.2);
    run(s, 30);
    return { s, p };
  };
  it('jumps away from the aim, whatever the feet do, and leaves caltrops', () => {
    const { s, p } = leap(3);
    expect(p.x).toBeLessThan(750);
    expect(Math.abs(p.y - 700)).toBeLessThan(5);
    expect(s.zones).toMatchObject([{ kind: 'caltrops' }]);
  });
  it('goes further and leaves more with the tier', () => {
    const a = leap(3), b = leap(5);
    expect(b.p.x).toBeLessThan(a.p.x - 20);
    expect(b.s.zones[0]!.r).toBeGreaterThan(a.s.zones[0]!.r);
  });
  it('is predicted to the same place', () => {
    const server = arena(), client = arena();
    client.replica = true;
    const input = { mx: 0, my: 1, ax: 0.6, ay: 0.8, buttons: BTN_ABILITY1 };
    for (let i = 0; i < 20; i++) { server.step([i ? IDLE : input]); client.predict(0, i ? IDLE : input, false); }
    expect([client.players[0]!.x, client.players[0]!.y]).toEqual([server.players[0]!.x, server.players[0]!.y]);
  });
});

it('a running fetch survives saving', () => {
  const s = arena();
  zombie(s, Z_WALKER, 1150, 700);
  run(s, 1, hold(BTN_ABILITY2));
  run(s, 30);
  expect(loadSim(JSON.parse(JSON.stringify(saveSim(s))))?.units[0]).toMatchObject({ state: DOG_STATE.hold });
});
