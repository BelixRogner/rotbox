import { describe, expect, it } from 'vitest';
import { RAISE, SOULS, UNITS, WEAPONS, WRAITH, Z_WALKER, weapon, wraithSeconds } from '../../../src/sim/content';
import { loadSim, saveSim } from '../../../src/sim/save';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, Sim, type PlayerInput } from '../../../src/sim/sim';
import { SOURCE } from '../../../src/sim/tally';
import { addUnit } from '../../../src/sim/units';

const IDLE: PlayerInput = { mx: 0, my: 0, buttons: 0 };
const press = (buttons: number): PlayerInput => ({ mx: 0, my: 0, buttons });

/** A wave in which nothing spawns, far from everything solid */
function arena(): Sim {
  const s = new Sim(3, 1, { characters: ['necromancer'] }), p = s.players[0]!;
  for (const a of p.abilities) a.tier = 3; // as strong as its numbers in content.ts say
  s.startWave();
  s.toSpawn = 0;
  s.barrels = [];
  p.x = p.px = 900; p.y = p.py = 700; p.face = 0;
  s.spawnZombie(0, 1e5, 1e5, 0); // keeps the wave going
  s.zstun[0] = 1e9;
  s.step([IDLE]); // the keys count as held right after the start of a wave
  return s;
}
const run = (s: Sim, ticks: number, input = IDLE) => { for (let i = 0; i < ticks; i++) s.step([input]); };
const zombie = (s: Sim, x: number, y: number) => { s.spawnZombie(Z_WALKER, x, y, 0); const i = s.zn - 1; s.zstun[i] = 1e9; return i; };
const kill = (s: Sim, i: number, owner = 0) => s.hurtZombie(i, 1e6, 0, 0, owner, false, false, 0);
const skeletons = (s: Sim) => s.units.filter((u) => u.kind === 'skeleton');

describe('souls', () => {
  it('every death nearby gives one, up to the limit, also by a skeleton or a barrel', () => {
    const s = arena(), p = s.players[0]!;
    kill(s, zombie(s, p.x + 100, p.y));
    kill(s, zombie(s, p.x + 100, p.y), -1);
    expect(p.souls).toBe(2);
    kill(s, zombie(s, p.x + SOULS.range + 50, p.y));
    expect(p.souls).toBe(2);
    for (let n = 0; n < 10; n++) kill(s, zombie(s, p.x + 90, p.y));
    expect(p.souls).toBe(SOULS.max);
  });
});

describe('raise dead', () => {
  it('spends the souls on as many skeletons, which climb out before they move', () => {
    const s = arena(), p = s.players[0]!;
    p.souls = 4;
    zombie(s, p.x + 300, p.y);
    s.step([press(BTN_ABILITY2)]);
    expect([skeletons(s).length, p.souls]).toEqual([4, 0]);
    const at = skeletons(s).map((u) => [u.x, u.y]);
    run(s, Math.floor(RAISE.rise * 60) - 2);
    expect(skeletons(s).map((u) => [u.x, u.y])).toEqual(at);
    run(s, 30);
    expect(skeletons(s).map((u) => [u.x, u.y])).not.toEqual(at);
    run(s, 60 * UNITS.skeleton.life);
    expect(s.units.length).toBe(0);
  });
  it('raises one without souls, with souls as many as the level allows, and a colossus at the last', () => {
    const made = [1, 3, 5].map((tier) => {
      const s = arena(), p = s.players[0]!;
      p.abilities[1].tier = tier;
      p.souls = SOULS.max;
      s.step([press(BTN_ABILITY2)]);
      return [skeletons(s).length, s.units.filter((u) => u.kind === 'colossus').length, Math.round(skeletons(s)[0]!.max)];
    });
    expect(made.map((m) => m.slice(0, 2))).toEqual([[2, 0], [4, 0], [6, 1]]);
    const none = arena();
    none.step([press(BTN_ABILITY2)]);
    expect(skeletons(none).length).toBe(1);
    expect(made[1]![2]).toBeGreaterThan(made[0]![2]!);
    const s = arena(), p = s.players[0]!;
    for (let n = 0; n < 2; n++) { p.souls = SOULS.max; p.abilityCd[1] = 0; s.step([press(BTN_ABILITY2)]); s.step([IDLE]); }
    expect(skeletons(s).length).toBe(UNITS.skeleton.limit);
  });
});

describe('wraith walk', () => {
  it('nothing hurts, nothing attacks, and it runs out', () => {
    const s = arena(), p = s.players[0]!;
    s.step([press(BTN_ABILITY1)]);
    expect(p.form).toBeCloseTo(wraithSeconds(3) - 1 / 60, 5);
    s.hurtPlayer(p, 50, p.x + 10, p.y);
    run(s, 20, press(BTN_PRIMARY | BTN_ABILITY2));
    expect([p.hp, s.bn, s.units.length]).toEqual([p.stats.maxHp, 0, 0]);
    run(s, Math.ceil(wraithSeconds(3) * 60));
    expect(p.form).toBe(0);
    s.hurtPlayer(p, 10, p.x + 10, p.y);
    expect(p.hp).toBeLessThan(p.stats.maxHp);
  });
  it('is faster, ends early on a second press and heals skeletons nearby', () => {
    const s = arena(), p = s.players[0]!, u = addUnit(s, p, 'skeleton', p.x, p.y + 30, 1)!;
    u.hp = u.max * 0.2;
    s.step([press(BTN_ABILITY1)]);
    const x = p.x;
    run(s, 30, { mx: 1, my: 0, buttons: 0 });
    expect(p.x - x).toBeGreaterThan(208 * 0.5 * (WRAITH.speed - 0.1));
    expect(u.hp).toBeGreaterThan(u.max * 0.2);
    s.step([press(BTN_ABILITY1)]);
    expect(p.form).toBe(0);
    expect(p.invuln).toBeLessThanOrEqual(0.25);
    expect(p.abilityCd[0]).toBeGreaterThan(0);
  });
  it('lasts longer with higher tiers', () => expect(wraithSeconds(3)).toBeGreaterThan(wraithSeconds(1)));
  it('the form of another utility is not a wraith', () => {
    const s = arena(), p = s.players[0]!;
    p.abilities[0] = { id: 'dash', tier: 1 }; // not bats: nobody attacks as those
    p.form = 1;
    run(s, 5, press(BTN_PRIMARY));
    expect(s.bn).toBeGreaterThan(0);
  });
});

describe('magic', () => {
  it('runs on mana that comes back', () => {
    for (const id of ['wand', 'skullstaff', 'soulstorm'] as const) expect(weapon(id).feed, id).toBe('mana');
    expect(WEAPONS.soulstorm.rarity).toBe(3);
  });
  /** A bolt that would just miss a zombie to the side of its way */
  const miss = (source: 'wand' | 'pistol') => {
    const s = arena(), p = s.players[0]!, i = zombie(s, p.x + 200, p.y + 45), hp = s.zhp[i]!;
    p.weapons[0] = { id: source, tier: 1 };
    s.step([press(BTN_PRIMARY)]);
    s.bn = 0;
    s.spawnBullet(p.x, p.y, 0, 520, 0.95, 5, 0, 0, 0, 0, false, false, source === 'wand' ? SOURCE.wand : SOURCE.pistol);
    run(s, 40);
    return hp - s.zhp[i]!;
  };
  it('turns towards zombies, other bullets fly straight', () => {
    expect(miss('wand')).toBeGreaterThan(0);
    expect(miss('pistol')).toBe(0);
  });
  it('flies the same way for a client and after loading', () => {
    const s = arena(), p = s.players[0]!;
    zombie(s, p.x + 150, p.y + 40);
    s.spawnBullet(p.x, p.y, 0, 430, 1, 1, 0, 0, 0, 0, false, false, SOURCE.soulstorm);
    const copy = loadSim(JSON.parse(JSON.stringify(saveSim(s))))!;
    copy.replica = true;
    for (let n = 0; n < 12; n++) { s.step([IDLE]); copy.stepReplica(new Set()); }
    expect(s.by[0]).toBeGreaterThan(p.y + 2);
    expect(copy.by[0]).toBeCloseTo(s.by[0]!, 2);
  });
});
