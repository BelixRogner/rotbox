import { describe, expect, it } from 'vitest';
import { SWORD, WHIRL } from '../../../src/sim/levels/sword';
import { shieldOf } from '../../../src/sim/kits/shield';
import { checkLevels } from './check';
import { FIRE, scene, type Scene } from './scene';

checkLevels('sword');

const swings = (s: Scene) => s.events.flatMap((e) => (e.t === 'swing' ? [e.mode ?? 0] : []));

describe('The sword', () => {
  it('II: every third cut in a row is a whirl that also hits behind', () => {
    const s = scene('knight', { weapon: ['sword', 2] }), behind = s.dummy(840, 700);
    while (swings(s).length < 2) s.run(1, FIRE);
    expect(s.hp(behind)).toBe(1e6);
    while (swings(s).length < 6) s.run(1, FIRE);
    expect(swings(s)).toEqual([0, 0, WHIRL, 0, 0, WHIRL]);
    expect(s.hp(behind)).toBeLessThan(1e6);
  });
  it('II: a pause breaks the row', () => {
    const s = scene('knight', { weapon: ['sword', 2] });
    while (swings(s).length < 2) s.run(1, FIRE);
    s.run(120);
    while (swings(s).length < 5) s.run(1, FIRE);
    expect(swings(s)).toEqual([0, 0, 0, 0, WHIRL]);
  });
  it('III: a crescent flies on, through everybody and beyond the blade', () => {
    const s = scene('knight', { weapon: ['sword', 3] }), far = [1020, 1055].map((x) => s.dummy(x, 700));
    s.run(1, FIRE); s.run(40);
    for (const id of far) expect(s.hp(id)).toBeLessThan(1e6);
    const near = scene('knight', { weapon: ['sword', 2] }), same = near.dummy(1055, 700);
    near.run(1, FIRE); near.run(40);
    expect(near.hp(same)).toBe(1e6);
  });
  it('IV: after the whirl the great sword falls, throws up and hallows the ground', () => {
    const s = scene('knight', { weapon: ['sword', 4] }), id = s.dummy(1000, 700);
    while (swings(s).length < 3) s.run(1, FIRE);
    const [fall] = s.forms(SWORD.dawn);
    expect(fall!.x).toBeGreaterThan(950);
    expect(s.sim.zones.map((z) => z.kind)).toEqual(['hallow']);
    expect(s.sim.zair[Array.from(s.sim.zid.subarray(0, s.sim.zn)).indexOf(id)]).toBeGreaterThan(0.3);
    // One seal at a time
    while (swings(s).length < 6) s.run(1, FIRE);
    expect(s.sim.zones).toHaveLength(1);
  });
  it('IV: the shield mends on hallowed ground', () => {
    const s = scene('knight', { weapon: ['sword', 4] });
    s.p.weapons[1] = { id: 'kite', tier: 1 };
    while (swings(s).length < 3) s.run(1, FIRE);
    const { max } = shieldOf(s.p)!, after = (on: boolean) => {
      const [z] = s.sim.zones;
      Object.assign(z!, { x: s.p.x + (on ? 0 : 500), y: s.p.y, life: 9 });
      s.p.guard = max * 0.2;
      s.run(30);
      return s.p.guard;
    };
    expect(after(true) - after(false)).toBeGreaterThan(max * 0.04);
  });
});
