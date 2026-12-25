import { expect, it } from 'vitest';
import { CHARACTERS, Z_RUNNER, type CharacterId } from '../../src/sim/content';
import { Sim } from '../../src/sim/sim';

// Several seeds, because each one is a little faster or slower
it('nobody can simply run away from a runner', () => {
  for (const char of Object.keys(CHARACTERS) as CharacterId[]) for (let seed = 1; seed <= 5; seed++) {
    const s = new Sim(seed, 1, { characters: [char] }), p = s.players[0]!;
    s.map.solid.fill(0);
    s.barrels = [];
    s.wave = 1;
    s.startWave();
    s.toSpawn = 0;
    p.x = p.px = 200; p.y = p.py = 700;
    s.units = [];
    s.spawnZombie(Z_RUNNER, 60, 700, 0);
    s.zhp[0] = s.zmax[0] = 1e9;
    const gap = () => p.x - s.zx[0]!, before = gap();
    for (let n = 0; n < 60 * 5 && gap() > 45; n++) s.step([{ mx: 1, my: 0, buttons: 0 }]);
    expect(gap(), char).toBeLessThan(before - 15);
  }
});
