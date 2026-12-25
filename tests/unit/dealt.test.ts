import { describe, expect, it } from 'vitest';
import { ZOMBIES, Z_BOSS } from '../../src/sim/content';
import { Sim, type GameEvent } from '../../src/sim/sim';

type Shown = Extract<GameEvent, { t: 'dealt' }>;
const IDLE = { mx: 0, my: 0, buttons: 0 };

function field(): { s: Sim; run: (ticks: number) => Shown[]; hit: (dmg: number, crit?: boolean, flame?: boolean, owner?: number) => void } {
  const s = new Sim(1, 2);
  s.god = true;
  s.toSpawn = 0;
  s.spawnZombie(Z_BOSS, 200, 200, 0);
  s.zstun[0] = 1e9;
  s.events = [];
  return {
    s,
    run: (ticks) => {
      for (let t = 0; t < ticks; t++) s.step([IDLE, IDLE]);
      const out = s.events.filter((e): e is Shown => e.t === 'dealt');
      s.events = [];
      return out;
    },
    hit: (dmg, crit = false, flame = false, owner = 0) => s.hurtZombie(0, dmg, 0, 0, owner, crit, flame, 0),
  };
}

describe('Numbers above zombies', () => {
  it('come at once for every hit, not only for critical ones', () => {
    const { run, hit } = field();
    hit(12);
    expect(run(1)).toMatchObject([{ player: 0, dmg: 12, how: 0 }]);
    run(30);
    hit(30, true);
    expect(run(1)).toMatchObject([{ dmg: 30, how: 1 }]);
  });

  it('add up fast hits and lose nothing', () => {
    const { run, hit } = field(), shown: Shown[] = [];
    for (let n = 0; n < 60; n++) { hit(2.5); shown.push(...run(1)); }
    shown.push(...run(60));
    expect(shown.reduce((sum, e) => sum + e.dmg, 0)).toBeGreaterThanOrEqual(148);
    expect(shown.length).toBeLessThan(7);
  });

  it('keep players apart, and tell fire and stabs from other hits', () => {
    const { s, run, hit } = field();
    hit(5, false, true);
    hit(9, false, false, 1);
    expect(run(1).map((e) => [e.player, e.how])).toEqual([[0, 3], [1, 0]]);
    run(60);
    s.events.push({ t: 'stab', x: 0, y: 0, a: 0, dmg: 40 });
    hit(40, true);
    expect(run(1)).toMatchObject([{ dmg: 40, how: 2 }]);
  });

  it('a critical hit comes at once and counts on its own', () => {
    const { run, hit } = field();
    hit(10); run(2);
    hit(10); hit(20, true);
    expect(run(1)).toMatchObject([{ dmg: 20, how: 1 }]);
    expect(run(30)).toMatchObject([{ dmg: 10, how: 0 }]);
  });

  it('show the last hit as well, and forget the zombie', () => {
    const { s, run, hit } = field();
    hit(5);
    run(1);
    hit(1e6);
    expect(run(1)).toMatchObject([{ dmg: 1e6 }]);
    run(200);
    expect(s.dealt.size).toBe(0);
    expect(ZOMBIES[Z_BOSS]!.hp).toBeLessThan(1e6);
  });
});
