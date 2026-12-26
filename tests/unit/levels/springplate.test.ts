import { describe, expect, it } from 'vitest';
import { PLATE, burstRadius, plateAir, plateRange, plateUses } from '../../../src/sim/levels/springplate';
import { hopping } from '../../../src/sim/content';
import { Sim, type Player, type PlayerInput } from '../../../src/sim/sim';
import { SOURCE } from '../../../src/sim/tally';
import { addUnit } from '../../../src/sim/units';
import { checkLevels } from './check';
import { scene, useOf } from './scene';

checkLevels('springplate');

/** A plate of this level in front of a tinkerer who has stepped aside, ready to throw to the right */
function plate(tier: number) {
  const s = scene('engineer', { ability: ['springplate', tier] });
  s.run(2); s.run(1, useOf('springplate'));
  s.p.y = s.p.py = 1000;
  s.run(60);
  const at = (id: number) => { const i = Array.from(s.sim.zid.subarray(0, s.sim.zn)).indexOf(id); return { i, x: s.sim.zx[i]!, y: s.sim.zy[i]! }; };
  return { ...s, u: s.sim.units[0]!, at };
}
/** Somebody of this side walks over a plate of this level. Gives back the game after the landing. */
function walkOver(tier: number, mode: 'coop' | 'arena', prepare: (s: Sim) => void = () => {}) {
  const s = new Sim(3, 2, { characters: ['engineer', 'survivor'], ...(mode === 'arena' ? { mode } : {}) }), [p, q] = s.players as [Player, Player];
  if (mode === 'coop') s.startWave(); else for (let n = 0; n < 10; n++) s.step([idle, idle]);
  s.map.solid.fill(0);
  s.toSpawn = 0;
  s.barrels = []; s.units = [];
  if (mode === 'coop') { s.spawnZombie(0, 1e5, 1e5, 0); s.zstun[0] = 1e9; }
  Object.assign(p, { x: 900, y: 300, px: 900, py: 300, face: 0, invuln: 0 });
  Object.assign(q, { x: 860, y: 700, px: 860, py: 700, invuln: 0 });
  q.stats.armor = q.stats.dodge = 0;
  const u = addUnit(s, p, 'springplate', 900, 700, 1)!;
  // It throws back where they came from
  u.state = tier; u.face = mode === 'arena' ? Math.PI : 0;
  prepare(s);
  const events = [], hp = q.hp, uses = u.hp;
  let most = 0, stun = 0, landed = 0;
  for (let n = 0; n < 60; n++) { s.events = []; s.step([idle, right]); events.push(...s.events); if (s.events.some((e) => e.t === 'touchdown')) landed = q.x; most = Math.max(most, q.fly); stun = Math.max(stun, q.stun); }
  return { s, q, u, events, lost: hp - q.hp, wear: uses - u.hp, most, stun, landed };
}
const idle: PlayerInput = { mx: 0, my: 0, buttons: 0 }, right: PlayerInput = { mx: 1, my: 0, buttons: 0 };

describe('The spring plate', () => {
  it('throws further and more often with every level, and says so', () => {
    for (let n = 2; n <= 5; n++) {
      expect(plateRange(n)).toBeGreaterThan(plateRange(n - 1));
      expect(plateUses(n)).toBeGreaterThan(plateUses(n - 1));
    }
    expect([1, 2, 3, 4, 5].map(plateUses)).toEqual([8, 12, 15, 17, 19]);
    for (const tier of [1, 2, 3, 4, 5]) {
      const { forms, dummy, run } = plate(tier);
      expect(forms(PLATE.burst)[0]).toMatchObject({ of: 'springplate', tier });
      dummy(900, 700); run(5);
      expect(forms(PLATE.throw)[0]).toMatchObject({ of: 'springplate', tier, n: 1 });
    }
  });
  it('II: whoever comes down knocks over those below, on level I only lands', () => {
    const fallen = (tier: number) => {
      const { dummy, run, hp, sim, at } = plate(tier), below = [-30, 0, 30].map((x) => dummy(900 + plateRange(tier) + x, 700));
      dummy(900, 700);
      let up = 0;
      for (let n = 0; n < 60; n++) { run(1); up = Math.max(up, ...below.map((id) => sim.zair[at(id).i]!)); }
      return { hurt: below.filter((id) => hp(id) < 1e6).length, up };
    };
    expect(fallen(1)).toEqual({ hurt: 0, up: 0 });
    expect(fallen(2).hurt).toBeGreaterThan(0);
    expect(fallen(2).up).toBeGreaterThan(0);
  });
  it('III: a friend comes down with a quake, below that only softly', () => {
    const quake = (tier: number) => {
      let id = 0;
      const { events, s } = walkOver(tier, 'coop', (sim) => { sim.spawnZombie(0, 1180, 740, 0); id = sim.zn - 1; sim.zhp[id] = sim.zmax[id] = 1e6; sim.zstun[id] = 1e6; });
      return [events.filter((e) => e.t === 'form' && e.kind === PLATE.quake).length, s.zhp[id]! < 1e6];
    };
    expect(quake(2)).toEqual([0, false]);
    expect(quake(3)).toEqual([1, true]);
  });
  it.each([1, 3, 4, 5])('IV: a turret of level %i aims first at whoever is in the air, and hits them', (level) => {
    const { sim, p, dummy, run, at, hp } = plate(4), gun = addUnit(sim, p, 'turret', 1050, 850, 1)!;
    gun.state = level; gun.cd = 1e9;
    // Right next to it, but not in the way
    dummy(1050, 1000);
    const thrown = dummy(900, 700);
    run(2);
    expect(sim.zfly[at(thrown).i]).toBeGreaterThan(plateAir(3));
    const before = hp(thrown);
    gun.cd = 0;
    while (sim.zfly[at(thrown).i]! > 0.03) run(1);
    expect(hp(thrown)).toBeLessThan(before);
  });
  it('IV: whoever is in the air takes twice the damage of a turret, and only of that', () => {
    const dealt = (tier: number, source: number) => {
      const { sim, dummy, run, at, hp } = plate(tier), id = dummy(900, 700);
      run(2);
      const before = hp(id);
      sim.hurtZombie(at(id).i, 10, 1, 0, 0, false, false, source);
      return before - hp(id);
    };
    expect(dealt(4, SOURCE.turret)).toBeCloseTo(2 * dealt(3, SOURCE.turret), 1);
    expect(dealt(4, SOURCE.pistol)).toBeCloseTo(dealt(3, SOURCE.pistol), 1);
  });
  it('V: they fly into the thickest crowd and burst there', () => {
    const { dummy, run, at, forms, hp } = plate(5), crowd = [0, 1, 2, 3, 4, 5].map((n) => dummy(640 + (n % 3) * 25, 500 + (n >> 1) * 20)), id = dummy(900, 700);
    run(100);
    expect(Math.hypot(at(id).x - 665, at(id).y - 520)).toBeLessThan(140);
    expect(forms(PLATE.boom)).toHaveLength(1);
    expect(crowd.filter((c) => hp(c) < 1e6).length).toBeGreaterThan(2);
  });
  it('never touches more than there may be at once', () => {
    const s = scene('engineer', { ability: ['springplate', 5] }), all = Array.from({ length: 40 }, (_, n) => s.dummy(900 + Math.cos(n) * (burstRadius - 30), 700 + Math.sin(n) * (burstRadius - 30)));
    s.run(2); s.run(1, useOf('springplate'));
    expect(all.filter((id) => s.hp(id) < 1e6).length).toBeLessThanOrEqual(12);
  });
});

describe('The damage of a spring plate', () => {
  it('counts for whoever put it down, in the numbers above the zombies as well as on the scoreboard', () => {
    const { s, events } = walkOver(5, 'coop', (sim) => {
      for (const dx of [0, 6]) { sim.spawnZombie(0, 900 + dx, 700, 0); sim.zhp[sim.zn - 1] = 10; sim.zstun[sim.zn - 1] = 1e6; }
      sim.players[1]!.x = 300;
    });
    for (let n = 0; n < 60; n++) { s.events = []; s.step([idle, idle]); events.push(...s.events); }
    const shown = events.flatMap((e) => (e.t === 'dealt' ? [e] : [])), [owner, other] = s.players as [Player, Player];
    expect(shown.length).toBeGreaterThan(0);
    expect(new Set(shown.map((e) => e.player))).toEqual(new Set([owner.id]));
    expect(owner.round.by.springplate).toMatchObject({ kills: 2 });
    expect([owner.kills, other.kills]).toEqual([2, 0]);
  });
  it('throws elite zombies as far as the others, and they stay elite', () => {
    const { sim, dummy, run, at } = plate(1), id = dummy(900, 700);
    sim.zelite[at(id).i] = 1;
    run(90);
    expect(at(id).x).toBeGreaterThan(900 + plateRange(1) * 0.8);
    expect(sim.zelite[at(id).i]).toBe(1);
  });
});

describe('The spring plate in the arena', () => {
  it('throws opponents where its owner was aiming, less far, and only once in a while', () => {
    const { landed, wear, events, most } = walkOver(1, 'arena');
    expect(landed).toBeGreaterThan(735);
    expect(landed).toBeLessThan(770);
    expect(most).toBeLessThan(0.35);
    expect(events.filter((e) => e.t === 'form' && e.kind === PLATE.jump)).toHaveLength(1);
    expect(wear).toBeGreaterThan(0);
  });
  it('hurts on landing from II on, stuns from IV on, and never for long', () => {
    expect(walkOver(1, 'arena').lost).toBe(0);
    const two = walkOver(2, 'arena'), four = walkOver(4, 'arena');
    expect([two.lost > 0, two.stun]).toEqual([true, 0]);
    expect(four.stun).toBeGreaterThan(0);
    expect(four.stun).toBeLessThan(0.7);
    expect(four.events.some((e) => e.t === 'form' && e.kind === PLATE.quake)).toBe(false);
  });
  it('counts as a hop as long as somebody is in the air', () => {
    const { q } = walkOver(1, 'coop');
    expect(hopping(q)).toBe(false);
    q.fly = 0.2;
    expect(hopping(q)).toBe(true);
  });
});
