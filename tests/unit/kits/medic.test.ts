import { describe, expect, it } from 'vitest';
import { PACK, REVIVE, Z_WALKER, ZONES, abilityPower, reviveHealth, reviveSeconds } from '../../../src/sim/content';
import { Bots } from '../../../src/sim/bot';
import { openLab } from '../../../src/sim/lab';
import { playScene } from '../../../src/sim/scenes';
import { loadSim, saveSim } from '../../../src/sim/save';
import { Writer, decodeSnapshot, encodeSnapshot } from '../../../src/net/protocol';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, Sim, type PlayerInput } from '../../../src/sim/sim';

const IDLE: PlayerInput = { mx: 0, my: 0, buttons: 0 }, HOLD: PlayerInput = { mx: 0, my: 0, buttons: BTN_ABILITY2 };
/** A medic and a friend who is down right next to them, in a wave in which nothing spawns */
function arena(tier = 3): Sim {
  const s = new Sim(3, 2, { characters: ['medic', 'tank'] }), [p, o] = s.players as [Sim['players'][0], Sim['players'][0]];
  s.startWave();
  s.toSpawn = 0;
  s.barrels = [];
  s.map.solid.fill(0);
  p.abilities[0].tier = p.abilities[1].tier = tier;
  p.x = p.px = 900; p.y = p.py = 700; p.face = 0;
  o.x = o.px = 930; o.y = o.py = 700; o.alive = false; o.hp = 0;
  s.spawnZombie(0, 1e5, 1e5, 0); // keeps the wave going
  s.zstun[0] = 1e9;
  s.step([IDLE, IDLE]);
  return s;
}
const run = (s: Sim, seconds: number, input = IDLE) => { for (let i = 0; i < Math.round(seconds * 60); i++) s.step([input, IDLE]); };
const zombie = (s: Sim, x: number, y = 700) => { s.spawnZombie(Z_WALKER, x, y, 0); const i = s.zn - 1; s.zrise[i] = 0; s.zstun[i] = 1e9; s.zhp[i] = 1e6; return i; };
const events = (s: Sim, t: string) => s.events.filter((e) => e.t === t).length;

describe('reviving', () => {
  it('takes its time standing still, then the friend is back in the wave', () => {
    const s = arena(), [p, o] = s.players;
    run(s, reviveSeconds(3) - 0.1, { mx: 1, my: 0, buttons: BTN_ABILITY2 | BTN_PRIMARY });
    expect([o!.alive, p!.x, s.bn, p!.ammo[0]]).toEqual([false, 900, 0, 12]);
    run(s, 0.2, HOLD);
    expect([o!.alive, s.phase, p!.mend]).toEqual([true, 'wave', 0]);
    expect(o!.hp / o!.stats.maxHp).toBeCloseTo(reviveHealth(3), 2);
    expect(p!.abilityCd[1]).toBeGreaterThan(5);
    expect([events(s, 'revived'), p!.round.revived]).toEqual([1, 1]);
  });
  it('gets faster and stronger with every level', () => {
    for (let n = 2; n <= 5; n++) {
      expect(reviveSeconds(n)).toBeLessThan(reviveSeconds(n - 1));
      expect(reviveHealth(n)).toBeGreaterThan(reviveHealth(n - 1));
    }
    expect(reviveSeconds(1)).toBeLessThan(4);
    expect(reviveHealth(1)).toBeLessThan(0.2);
  });
  it('letting go starts all over', () => {
    const s = arena(), [p, o] = s.players;
    run(s, reviveSeconds(3) - 0.5, HOLD);
    run(s, 0.1);
    expect(p!.mend).toBe(0);
    run(s, 1, HOLD);
    expect(o!.alive).toBe(false);
  });
  it('works with zombies close by, as long as they do not hit', () => {
    const s = arena(), [, o] = s.players;
    zombie(s, 850); zombie(s, 980);
    run(s, reviveSeconds(3) + 0.1, HOLD);
    expect([o!.alive, events(s, 'interrupted')]).toEqual([true, 0]);
  });
  it('a hit breaks it off', () => {
    const s = arena(), [p] = s.players;
    run(s, 1, HOLD);
    expect(p!.mend).toBeGreaterThan(0.9);
    s.hurtPlayer(p!, 5, 0, 0);
    expect([p!.mend, p!.abilityCd[1]]).toEqual([0, REVIVE.retry]);
  });
  it('is not for opponents or for those who have left', () => {
    for (const change of [{ team: 1 }, { gone: true }]) {
      const s = arena();
      Object.assign(s.players[1]!, change);
      run(s, 0.1, HOLD);
      expect(s.players[0]!.mend).toBe(0);
    }
  });
  it('reaches the clients: progress, the pack on the ground and what happened', () => {
    const s = arena();
    run(s, 1, { ...HOLD, buttons: BTN_ABILITY1 | BTN_ABILITY2 });
    s.events = [{ t: 'revived', player: 1 }, { t: 'interrupted', player: 0 }, { t: 'healed', player: 1, hp: 30 }];
    const got = decodeSnapshot(encodeSnapshot(new Writer(), s, { frame: 1, ack: 0, shopLeft: 0, area: { l: 0, r: 4000, t: 0, b: 4000 }, bots: new Set(), events: s.events, own: new Set() }));
    expect(got.players[0]!.mend).toBeCloseTo(s.players[0]!.mend, 4);
    expect(got.zones.map((z) => z.kind)).toEqual(['medpack']);
    expect(got.events).toEqual(s.events);
  });
  it('goes on after loading, and a client never revives by itself', () => {
    const s = arena();
    run(s, 2, HOLD);
    const copy = loadSim(JSON.parse(JSON.stringify(saveSim(s))))!;
    expect(copy.players[0]!.mend).toBe(s.players[0]!.mend);
    copy.replica = true;
    for (let i = 0; i < 600; i++) copy.predict(0, HOLD, false);
    expect(copy.players[1]!.alive).toBe(false);
  });
});

describe('the shock', () => {
  it('hurts and stuns all around when nobody is down', () => {
    const s = arena();
    s.players[1]!.alive = true; s.players[1]!.hp = 50;
    const near = zombie(s, 960), far = zombie(s, 1200);
    s.zstun[near] = 0;
    run(s, 1 / 60, HOLD);
    expect([s.zhp[near]! < 1e6, s.zstun[near]! > 0.5, s.zhp[far]]).toEqual([true, true, 1e6]);
  });
});

describe('first aid', () => {
  it('heals the first hurt friend who steps on it, others leave it', () => {
    const s = arena(), [p, o] = s.players;
    Object.assign(o!, { alive: true, hp: o!.stats.maxHp, x: 960, px: 960 });
    run(s, 1 / 60, { ...IDLE, buttons: BTN_ABILITY1 });
    expect(s.zones).toMatchObject([{ kind: 'medpack', x: 900 + PACK.throw }]);
    run(s, 0.5);
    expect(s.zones).toHaveLength(1);
    o!.hp = 50;
    run(s, 1 / 60);
    expect(o!.hp).toBeGreaterThanOrEqual(50 + ZONES.medpack.heals);
    expect([s.zones.length, p!.hp]).toEqual([0, p!.stats.maxHp]);
  });
  it('gives the medic half, and little at first', () => {
    const got = (tier: number) => {
      const s = arena(tier), p = s.players[0]!;
      p.hp = 20; p.stats.regen = 0;
      run(s, 1 / 60, { ...IDLE, buttons: BTN_ABILITY1 });
      p.x = 960;
      run(s, 1 / 60);
      return p.hp - 20;
    };
    for (const tier of [1, 3, 5]) expect(got(tier)).toBeCloseTo(ZONES.medpack.heals * abilityPower(tier) * PACK.self, 1);
  });
  it('friends close by slowly heal', () => {
    const s = arena(), o = s.players[1]!;
    Object.assign(o, { alive: true, hp: 50 });
    run(s, 2);
    expect(o.hp).toBeGreaterThan(51.5);
    o.x = 1300; o.hp = 50;
    run(s, 2);
    expect(o.hp).toBeLessThan(50.5);
  });
});

describe('computer players', () => {
  it('walk over to a fallen friend and bring them back', () => {
    const s = arena(), [p, o] = s.players;
    p!.cpu = 'hard';
    p!.x = p!.px = 600;
    s.zx[0] = 2000; s.zy[0] = 200;
    const bots = new Bots(4);
    for (let t = 0; t < 60 * 25 && !o!.alive; t++) s.step(bots.drive(s, [IDLE, IDLE]));
    expect(o!.alive).toBe(true);
  });
  it('get to a friend between zombies, however much room they like to keep', () => {
    let saved = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = arena(), [p, o] = s.players;
      p!.cpu = 'hard';
      p!.x = p!.px = 600;
      for (const a of [1, 3, 5]) zombie(s, o!.x + Math.cos((a * Math.PI) / 3) * 100, o!.y + Math.sin((a * Math.PI) / 3) * 100);
      const bots = new Bots(seed);
      for (let t = 0; t < 60 * 15 && !o!.alive; t++) s.step(bots.drive(s, [IDLE, IDLE]));
      if (o!.alive) saved++;
    }
    expect(saved).toBeGreaterThan(5);
  });
  it('the rescue scene of the lab has somebody to revive', () => {
    const s = new Sim(1, 1, { characters: ['medic'] });
    openLab(s);
    playScene(s, 0, 'rescue');
    const o = s.players.find((q) => q.cpu)!;
    expect([o.alive, o.team]).toEqual([false, 0]);
    for (let i = 0; i < 300; i++) s.step([IDLE]);
    expect(o.alive).toBe(false);
    playScene(s, 0, 'rescue');
    expect(s.players.filter((q) => !q.gone)).toHaveLength(2);
    playScene(s, 0, 'crowd');
    expect(s.players.filter((q) => !q.gone)).toHaveLength(1);
  });
});
