import { describe, expect, it } from 'vitest';
import { capacity, weaponAt } from '../../../src/sim/content';
import { LAST, PISTOL } from '../../../src/sim/levels/pistol';
import type { GameEvent } from '../../../src/sim/sim';
import { checkLevels } from './check';
import { FIRE, scene } from './scene';

checkLevels('pistol');

const modes = (events: readonly GameEvent[]) => events.flatMap((e) => (e.t === 'shot' ? [e.mode ?? 0] : []));

describe('The pistol', () => {
  it('II: only the last round of a magazine is the last word', () => {
    const s = scene('gunner', { weapon: ['pistol', 2] }), size = capacity('pistol', 2);
    s.p.stats.endless = 0;
    const shots = modes(s.run(60 * 6, FIRE)).slice(0, size);
    expect(shots).toEqual([...Array(size - 1).fill(0), LAST]);
  });
  it('II: whoever never reloads has it after as many shots', () => {
    const s = scene('gunner', { weapon: ['pistol', 2] }), size = capacity('pistol', 2);
    s.p.stats.endless = 1;
    const shots = modes(s.run(60 * 12, FIRE));
    expect(shots.indexOf(LAST)).toBe(size - 1);
    expect(shots.indexOf(LAST, size)).toBe(2 * size - 1);
  });
  it('II: it hurts more, and goes through three more', () => {
    const s = scene('engineer', { weapon: ['pistol', 2] }), row = [0, 1, 2, 3].map((n) => s.dummy(960 + n * 45, 700));
    s.run(30, FIRE);
    const one = 1e6 - s.hp(row[0]!);
    s.p.ammo[0] = 1; s.p.weaponCd[0] = 0;
    const before = row.map(s.hp);
    s.run(12, FIRE); s.run(30);
    const now = row.map(s.hp);
    expect(one).toBeGreaterThan(0);
    expect(row.map((_, n) => before[n]! > now[n]!)).toEqual([true, true, true, true]);
    expect(before[0]! - now[0]!).toBeGreaterThan(weaponAt('pistol', 2).damage * 3);
  });
  it('III: the third tap in a row cracks, and hurts the neighbour', () => {
    const s = scene('engineer', { weapon: ['pistol', 3] }), a = s.dummy(1000, 700), b = s.dummy(1010, 745);
    while (s.forms(PISTOL.crack).length === 0 && s.sim.tick < 2000) s.run(1, FIRE);
    expect(modes(s.events).length).toBeGreaterThanOrEqual(3);
    expect(modes(s.events).length).toBeLessThanOrEqual(5);
    expect(s.hp(a)).toBeLessThan(1e6);
    expect(s.hp(b)).toBeLessThan(1e6);
    expect(s.sim.zmark[1]).toBe(0);
  });
  it('III: the marks fade when nobody goes on', () => {
    const s = scene('engineer', { weapon: ['pistol', 3] });
    s.dummy(1000, 700);
    while (!s.sim.zmark[1] && s.sim.tick < 200) s.run(1, FIRE);
    expect(s.sim.zmark[1]).toBe(1);
    s.run(170);
    expect(s.sim.zmark[1]).toBe(0);
  });
  it('IV: The Judge is another gun, and passes the bullet on when somebody dies', () => {
    const { capacity: size, damage, cooldown } = weaponAt('pistol', 4), first = weaponAt('pistol', 1);
    expect(size).toBe(6);
    expect(cooldown).toBeGreaterThan(first.cooldown);
    expect(damage).toBe(first.damage);
    const s = scene('engineer', { weapon: ['pistol', 4] });
    s.dummy(980, 700, 1);
    // Off the line, so only a bullet that turns gets there
    const other = s.dummy(1040, 800);
    s.run(1, FIRE); s.run(40);
    expect(s.forms(PISTOL.pass)).toHaveLength(1);
    expect(s.hp(other)).toBeLessThan(1e6);
  });
  it('does nothing special at level I', () => {
    const s = scene('engineer', { weapon: ['pistol', 1] });
    s.dummy(1000, 700);
    expect(new Set(modes(s.run(60 * 8, FIRE)))).toEqual(new Set([0]));
    expect(s.events.some((e) => e.t === 'form')).toBe(false);
  });
});
