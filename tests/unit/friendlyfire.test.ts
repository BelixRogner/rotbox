import { describe, expect, it } from 'vitest';
import { botInput, botShop } from '../../src/sim/bot';
import { THROW, throwStrength, FRIENDLY_FIRE, FRIENDLY_KNOCK, WEAPONS, type AbilityId, type WeaponId } from '../../src/sim/content';
import { addOpponent, giveAbility, giveWeapon, openLab, removeOpponent, resetLab, spawnGroup } from '../../src/sim/lab';
import { BTN_ABILITY2, BTN_PRIMARY, Sim, type Player, type PlayerInput, TICK } from '../../src/sim/sim';

const idle: PlayerInput = { mx: 0, my: 0, buttons: 0 };

function run(s: Sim, ticks: number, input: PlayerInput = idle): void {
  for (let t = 0; t < ticks; t++) {
    s.events = [];
    s.step(s.players.map((p) => (p.id ? idle : input)));
  }
}
/** Player 0 looks at player 1, on a free field without zombies */
function duel(friendlyFire: boolean, distance = 60): Sim {
  const s = new Sim(1, 2, { friendlyFire });
  s.map.solid.fill(0);
  s.barrels = [];
  s.toSpawn = 0;
  // A zombie far away keeps the wave going
  s.spawnZombie(0, 100, 100, 1e9);
  const [a, b] = s.players as [Player, Player];
  Object.assign(a, { x: 1000, y: 800, face: 0 });
  Object.assign(b, { x: 1000 + distance, y: 800 });
  run(s, 1);
  return s;
}
const lost = (s: Sim, pid = 1) => s.players[pid]!.stats.maxHp - s.players[pid]!.hp;

/** Ticks to hold the key for a grenade that lands 250 away */
const HOLD = Math.round((throwStrength(250) * THROW.full) / TICK) + 1;
/** Every way a player can cause damage to friends: spike traps never do. Each starts the attack and runs long enough for it to arrive. */
const ATTACKS: [string, number, (s: Sim) => void][] = [
  ...(Object.keys(WEAPONS) as WeaponId[]).filter((id) => !['shield', 'tool'].includes(WEAPONS[id].kind)).map((id): [string, number, (s: Sim) => void] =>
    [id, 60, (s) => { giveWeapon(s, 0, 0, id, 1); run(s, 30, { ...idle, buttons: BTN_PRIMARY }); run(s, 40); }]),
  ...([['grenade', 250, 70], ['shockwave', 90, 5], ['turret', 160, 90]] as [AbilityId, number, number][]).map(([id, distance, ticks]): [string, number, (s: Sim) => void] =>
    [id, distance, (s) => {
      giveAbility(s, 0, id, 3);
      // The turret shoots at zombies, the friend stands in between
      if (id === 'turret') s.spawnZombie(4, s.players[0]!.x + 320, s.players[0]!.y, 0);
      if (id === 'turret') s.zstun[s.zn - 1] = 1e9;
      run(s, id === 'grenade' ? HOLD : 1, { ...idle, buttons: BTN_ABILITY2 });
      run(s, ticks);
    }]),
];

describe('Friendly fire', () => {
  for (const [name, distance, attack] of ATTACKS)
    it(`${name} hurts friends only when it is on`, () => {
      const off = duel(false, distance), on = duel(true, distance);
      attack(off);
      attack(on);
      expect(lost(off)).toBe(0);
      expect(lost(on)).toBeGreaterThan(0);
      expect(lost(on, 0), 'the attacker').toBe(0);
      expect(on.players[0]!.kills).toBe(0);
      // Damage to friends does not count. The turret also shoots the zombie behind them.
      if (name !== 'turret') expect(on.players[0]!.damage).toBe(0);
    });

  it('deals a share of the damage, so fast weapons keep their rate', () => {
    for (const id of ['pistol', 'minigun'] as const) {
      const s = duel(true);
      giveWeapon(s, 0, 0, id, 1);
      let hits = 0;
      for (let t = 0; t < 40; t++) {
        run(s, 1, { ...idle, buttons: BTN_PRIMARY });
        for (const e of s.events) {
          if (e.t !== 'hurt') continue;
          hits++;
          const share = e.dmg / (WEAPONS[id].damage * FRIENDLY_FIRE);
          expect(share).toBeCloseTo(share > 1.5 ? 2 : 1); // 2 for a critical hit
        }
        Object.assign(s.players[1]!, { x: 1060, y: 800, kx: 0, ky: 0 });
      }
      expect(hits, id).toBeGreaterThanOrEqual(Math.floor(0.6 / WEAPONS[id].cooldown));
      expect(s.players[1]!.invuln).toBeLessThanOrEqual(0);
    }
  });

  it('respects invulnerability and pushes only a little', () => {
    const s = duel(true);
    s.players[1]!.invuln = 10;
    run(s, 30, { ...idle, buttons: BTN_PRIMARY });
    expect(lost(s)).toBe(0);
    s.players[1]!.invuln = 0;
    for (let t = 0; t < 30 && !lost(s); t++) run(s, 1, { ...idle, buttons: BTN_PRIMARY });
    expect(Math.hypot(s.players[1]!.kx, s.players[1]!.ky)).toBeLessThanOrEqual(FRIENDLY_KNOCK);
  });

  it('can take a friend down without counting as a kill', () => {
    const s = duel(true);
    s.players[1]!.hp = 1;
    run(s, 30, { ...idle, buttons: BTN_PRIMARY });
    expect(s.players[1]!.alive).toBe(false);
    expect(s.players[0]!.kills).toBe(0);
  });

  it('does nothing on a replica', () => {
    const s = duel(true);
    s.replica = true;
    for (let t = 0; t < 60; t++) {
      s.predict(0, { ...idle, buttons: BTN_PRIMARY }, false);
      s.stepReplica(new Set([0]));
    }
    expect(lost(s)).toBe(0);
  });

  it('off, a game without bots is exactly the same as without any setup', () => {
    const play = (s: Sim) => {
      for (let t = 0; t < 5000 && s.phase !== 'over'; t++) {
        s.events = [];
        if (s.phase === 'shop') s.players.forEach((p) => botShop(s, p.id));
        else s.step(s.players.map((p) => botInput(s, p.id)));
      }
      return [s.tick, s.wave, s.zn, s.rng.state, s.players, Array.from(s.zx.subarray(0, s.zn))];
    };
    expect(play(new Sim(7, 3, { friendlyFire: false }))).toEqual(play(new Sim(7, 3)));
  });
});

describe('Opponents in the lab', () => {
  function arena(): Sim {
    const s = new Sim(1, 1);
    openLab(s);
    run(s, 1);
    return s;
  }
  function facing(s: Sim): Player {
    const foe = addOpponent(s, 'normal')!, me = s.players[0]!;
    Object.assign(foe, { x: me.x + 60, y: me.y, invuln: 0 });
    me.face = 0;
    return foe;
  }

  it('are hurt with full damage whatever the friendly fire setting, and hurt back', () => {
    const s = arena(), foe = facing(s);
    run(s, 2, { ...idle, buttons: BTN_PRIMARY });
    run(s, 10);
    expect(foe.stats.maxHp - foe.hp).toBeCloseTo(WEAPONS.pistol.damage, 0);
    s.step([idle, { mx: 0, my: 0, ax: -1, ay: 0, buttons: BTN_PRIMARY }]);
    run(s, 10);
    expect(lost(s, 0)).toBeGreaterThan(0);
    expect(s.lab!.duelDamage).toBeGreaterThan(0);
  });

  it('count in the duel, never end the lab and come back', () => {
    const s = arena(), foe = facing(s);
    foe.hp = 1;
    run(s, 30, { ...idle, buttons: BTN_PRIMARY });
    expect([foe.alive, s.lab!.duel, s.players[0]!.kills]).toEqual([false, [1, 0], 0]);
    run(s, 120);
    expect(foe.alive).toBe(true);
    s.players[0]!.hp = 1;
    s.players[0]!.invuln = 0;
    foe.weaponCd = [0, 0];
    foe.buttons = 0;
    Object.assign(s.players[0]!, { x: foe.x - 60, y: foe.y });
    for (let t = 0; t < 30; t++) s.step([idle, { mx: 0, my: 0, ax: -1, ay: 0, buttons: BTN_PRIMARY }]);
    expect([s.lab!.duel, s.phase]).toEqual([[1, 1], 'wave']);
  });

  it('are hit by grenades, shockwaves and turrets and attacked by zombies', () => {
    for (const id of ['grenade', 'shockwave', 'turret'] as const) {
      const s = arena(), foe = facing(s);
      if (id === 'grenade') foe.x = s.players[0]!.x + 250;
      giveAbility(s, 0, id, 3);
      run(s, id === 'grenade' ? HOLD : 1, { ...idle, buttons: BTN_ABILITY2 });
      run(s, 90);
      expect(s.lab!.duelDamage, id).toBeGreaterThan(0);
    }
    const s = arena(), foe = addOpponent(s, 'easy')!;
    foe.invuln = 0;
    spawnGroup(s, foe.id, 0, 8);
    let bitten = 0;
    for (let t = 0; t < 600; t++) {
      run(s, 1);
      bitten += s.events.filter((e) => e.t === 'hurt' && e.player === foe.id).length;
    }
    expect(bitten).toBeGreaterThan(0);
  });

  it('are at most three, can be removed and leave no trace after a reset', () => {
    const s = arena();
    for (let i = 0; i < 3; i++) expect(addOpponent(s, 'hard')).not.toBeNull();
    expect(addOpponent(s, 'hard')).toBeNull();
    expect([s.players.length, s.headcount]).toEqual([4, 1]);
    removeOpponent(s, 2);
    expect(addOpponent(s, 'easy')!.id).toBe(2);
    removeOpponent(s, 0); // not an opponent
    expect(s.players[0]!.gone).toBe(false);
    resetLab(s);
    expect(s.players.map((p) => [p.gone, p.team])).toEqual([[false, 0], [true, 1], [true, 1], [true, 1]]);
  });
});
