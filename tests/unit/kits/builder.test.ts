import { describe, expect, it } from 'vitest';
import { MASON, UNITS, WALL, ZOMBIES, ZONES, Z_BRUTE, Z_WALKER } from '../../../src/sim/content';
import { TILE, wallSpots } from '../../../src/sim/map';
import { loadSim, saveSim } from '../../../src/sim/save';
import { BTN_ABILITY1, BTN_PRIMARY, PLAYER_RADIUS, Sim } from '../../../src/sim/sim';
import { addUnit, addZone, reaches } from '../../../src/sim/units';

const IDLE = { mx: 0, my: 0, buttons: 0 };

/** An empty field with the builder in the middle of a tile, in a wave in which nothing spawns */
function arena(): Sim {
  const s = new Sim(3, 1, { characters: ['builder'] }), p = s.players[0]!;
  for (const a of p.abilities) a.tier = 3; // as strong as its numbers in content.ts say
  s.map.solid.fill(0);
  s.startWave();
  s.toSpawn = 0;
  s.barrels = [];
  p.x = p.px = 925; p.y = p.py = 725; p.face = 0;
  s.spawnZombie(0, 1e5, 1e5, 0); // keeps the wave going
  s.zstun[0] = 1e9;
  return s;
}
const run = (s: Sim, ticks: number, input = IDLE) => { for (let i = 0; i < ticks; i++) s.step([input]); };
/** Presses the utility while looking this way */
function build(s: Sim, face: number): void {
  const p = s.players[0]!;
  p.abilityCd = [0, 0];
  p.buttons = 0;
  s.step([{ ...IDLE, ax: Math.cos(face), ay: Math.sin(face), buttons: BTN_ABILITY1 }]);
}
const fortify = (s: Sim) => { for (const face of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) build(s, face); };
const walls = (s: Sim) => s.units.filter((u) => u.kind === 'wall');
/** Index of the only zombie that is not the one far away */
const only = (s: Sim) => s.zn - 1;

describe('building', () => {
  it('puts a row of blocks across the facing direction, on the tiles', () => {
    const s = arena();
    build(s, 0.2);
    expect(walls(s).map((u) => [u.x, u.y])).toEqual([[975, 675], [975, 725], [975, 775]]);
    build(s, Math.PI / 2);
    expect(walls(s).slice(3).map((u) => [u.x, u.y])).toEqual([[875, 775], [925, 775]]); // the corner was taken
  });
  it('four presses make a closed room of eight blocks around the builder', () => {
    const s = arena(), p = s.players[0]!;
    fortify(s);
    expect(walls(s).length).toBe(8);
    const room = { x: p.x, y: p.y };
    for (const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]] as const) {
      run(s, 60, { mx, my, buttons: 0 });
      expect(Math.abs(p.x - room.x)).toBeLessThan(TILE / 2);
      expect(Math.abs(p.y - room.y)).toBeLessThan(TILE / 2);
    }
  });
  it('never builds into solid things, barrels or players', () => {
    const s = arena(), p = s.players[0]!;
    s.map.solid[14 * 48 + 19] = 1; // the tile right of the builder
    s.barrels = [{ x: 975, y: 675, hp: 12 }];
    build(s, 0);
    expect(walls(s).map((u) => u.y)).toEqual([775]);
    for (const x of [926, 949, 951, 974]) for (const spot of wallSpots(x, p.y, 0, PLAYER_RADIUS, WALL.width)) expect(spot.x - TILE / 2).toBeGreaterThanOrEqual(x + PLAYER_RADIUS);
  });
  it('shoves a zombie out of the way instead of building it in', () => {
    const s = arena();
    s.spawnZombie(Z_WALKER, 975, 725, 0);
    s.zstun[only(s)] = 1e9;
    build(s, 0);
    const i = only(s);
    for (const u of walls(s)) expect(reaches(u, s.zx[i]!, s.zy[i]!, 12)).toBe(false);
    expect(s.zx[i]!).toBeGreaterThan(1000);
  });
  it('keeps at most so many blocks, the oldest goes', () => {
    const s = arena(), p = s.players[0]!;
    for (let n = 0; n < 6; n++) { p.x = 525 + n * 150; build(s, 0); }
    expect(walls(s).length).toBe(UNITS.wall.limit);
  });
});

describe('zombies and walls', () => {
  it('break through to a builder who is walled in completely', () => {
    const s = arena(), p = s.players[0]!;
    fortify(s);
    for (let n = 0; n < 6; n++) s.spawnZombie(Z_WALKER, 600 + n * 25, 725, 0);
    s.spawnZombie(Z_BRUTE, 1300, 900, 0);
    s.spawnZombie(ZOMBIES.length - 1, 900, 300, 0); // the boss fits through the path finding too
    const before = walls(s).length;
    let ticks = 0;
    while (p.hp === p.stats.maxHp && ticks < 60 * 90) { s.step([IDLE]); ticks++; }
    expect(walls(s).length).toBeLessThan(before);
    expect(p.hp).toBeLessThan(p.stats.maxHp);
  });
  it('one walker alone gets through, sooner or later', () => {
    const s = arena(), p = s.players[0]!;
    fortify(s);
    s.spawnZombie(Z_WALKER, 600, 725, 0);
    let ticks = 0;
    while (p.hp === p.stats.maxHp && ticks < 60 * 200) { s.step([IDLE]); ticks++; }
    expect(p.hp).toBeLessThan(p.stats.maxHp);
    // Tanky: a single one takes well over a minute
    expect(ticks).toBeGreaterThan(60 * 60);
  });
  it('walk around a short wall instead of biting it', () => {
    const s = arena(), p = s.players[0]!;
    build(s, 0);
    s.spawnZombie(Z_WALKER, 1100, 725, 0);
    let ticks = 0;
    while (p.hp === p.stats.maxHp && ticks < 60 * 12) { s.step([IDLE]); ticks++; }
    expect(p.hp).toBeLessThan(p.stats.maxHp);
    expect(walls(s).every((u) => u.hp > u.max * 0.95)).toBe(true);
  });
  it('cannot see through walls', () => {
    const s = arena(), p = s.players[0]!;
    build(s, 0);
    run(s, 1);
    expect(s.map.lineOfSight(p.x, p.y, 1100, p.y)).toBe(false);
    expect(s.map.lineOfSight(p.x, p.y, 700, p.y)).toBe(true);
    s.units = [];
    run(s, 1);
    expect(s.map.lineOfSight(p.x, p.y, 1100, p.y)).toBe(true);
  });
  it('stop acid and bullets, those of the builder too', () => {
    const s = arena(), p = s.players[0]!;
    build(s, 0);
    const wall = walls(s)[1]!, hp = wall.hp;
    s.shots.push({ id: 1, x: 1040, y: 725, px: 1040, py: 725, vx: -300, vy: 0, life: 2, damage: 30 });
    s.spawnBullet(p.x + 16, p.y, 0, 900, 1, 40, 0, 3, 0, 0, false, false, 0);
    run(s, 30);
    expect(s.shots.length).toBe(0);
    expect(s.bn).toBe(0);
    expect(wall.hp).toBeLessThan(hp - 40); // less what the mason has repaired meanwhile
    expect(p.hp).toBe(p.stats.maxHp);
  });
});

describe('the mason', () => {
  it('repairs own structures close by, slowly', () => {
    const s = arena(), p = s.players[0]!;
    const near = addUnit(s, p, 'wall', 1025, 725, 1)!, far = addUnit(s, p, 'wall', 1425, 725, 1)!;
    near.hp = far.hp = 100;
    run(s, 600);
    expect(near.hp).toBeCloseTo(100 + near.max * MASON.perSecond * 10, 0);
    expect(far.hp).toBe(100);
  });
  it('does not repair what a zombie is biting', () => {
    const s = arena(), p = s.players[0]!, wall = addUnit(s, p, 'wall', 975, 725, 1)!;
    s.spawnZombie(Z_WALKER, 1014, 725, 0);
    s.zstun[only(s)] = 1e9;
    wall.hp = 100;
    run(s, 120);
    expect(wall.hp).toBeLessThanOrEqual(100);
  });
  it('mends with the hammer and shows it', () => {
    const s = arena(), p = s.players[0]!, wall = addUnit(s, p, 'wall', 975, 725, 1)!;
    wall.hp = 100;
    p.buttons = 0;
    s.step([{ ...IDLE, ax: 1, ay: 0, buttons: BTN_PRIMARY }]);
    expect(wall.hp).toBeGreaterThan(100 + wall.max * 0.09);
    expect(s.events.some((e) => e.t === 'mend')).toBe(true);
  });
});

describe('spike trap', () => {
  it('wears out by being walked over, less when upgraded', () => {
    const life = (power: number) => {
      const s = arena(), p = s.players[0]!;
      addZone(s, p, 'spikes', 1200, 725, power);
      for (let n = 0; n < 4; n++) { s.spawnZombie(Z_BRUTE, 1200, 725, 0); s.zstun[only(s)] = 1e9; }
      run(s, 120);
      return s.zones[0]!.life;
    };
    expect(life(1)).toBeLessThan(ZONES.spikes.life - 2 - 3);
    expect(life(1.9)).toBeGreaterThan(life(1));
  });
});

it('furious zombies tear walls down fast, and the hammer does not help any more', () => {
  const s = arena(), p = s.players[0]!, wall = addUnit(s, p, 'wall', 975, 725, 1)!;
  s.spawnZombie(Z_WALKER, 1014, 725, 0);
  const pinned = (ticks: number) => {
    for (let t = 0; t < ticks; t++) { s.zx[only(s)] = 1014; s.zy[only(s)] = 725; run(s, 1); }
  };
  s.god = true;
  pinned(60 * 5);
  expect(s.units).toContain(wall);
  pinned(60 * 300);
  expect(s.units).not.toContain(wall);
});

it('walls survive a save and the next wave', () => {
  const s = arena();
  fortify(s);
  const again = loadSim(JSON.parse(JSON.stringify(saveSim(s))))!;
  expect(again.units).toEqual(s.units);
  s.startWave();
  expect(walls(s).length).toBe(8);
});
