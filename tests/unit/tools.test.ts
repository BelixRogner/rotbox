import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WEAPONS, fits, type CharacterId, CHARACTERS, type WeaponDef } from '../../src/sim/content';
import { KIT_TOOLS } from '../../src/sim/kits';
import type { Tool } from '../../src/sim/kits/types';
import { BTN_ABILITY1, BTN_SECONDARY, Sim, TICK } from '../../src/sim/sim';
import { toolReady, toolWait } from '../../src/sim/tools';

/** The mechanism alone, with the tool of the builder turned into one that has a cooldown and can be held */
const def = WEAPONS.trap as WeaponDef, before = { ...def }, tool = KIT_TOOLS.trap;
let taps = 0, held = 0, busy = false;
const fake: Tool = {
  tap: () => { taps++; return true; },
  hold(_, p, __, down) {
    if (!down || !busy) { p.mend = 0; return false; }
    held++;
    p.mend += TICK;
    return true;
  },
};
beforeEach(() => {
  taps = held = 0;
  busy = false;
  for (const k of ['feed', 'capacity', 'reload', 'tiers'] as const) delete def[k];
  def.cooldown = 3;
  KIT_TOOLS.trap = fake;
});
afterEach(() => { Object.assign(def, before); KIT_TOOLS.trap = tool; });

function start(): Sim {
  const s = new Sim(3, 1, { characters: ['builder'] });
  s.startWave();
  s.toSpawn = 0;
  s.spawnZombie(0, 1e5, 1e5, 0);
  s.step([{ mx: 0, my: 0, buttons: 0 }]);
  return s;
}
const run = (s: Sim, ticks: number, buttons = 0) => { for (let i = 0; i < ticks; i++) s.step([{ mx: 0, my: 0, buttons }]); };

describe('A tool with a cooldown', () => {
  it('is used once per press and is ready again after its cooldown', () => {
    const s = start(), p = s.players[0]!;
    run(s, 30, BTN_SECONDARY);
    expect([taps, toolReady(p, 1), p.weapons[p.active].id]).toEqual([1, false, 'hammer']);
    for (let n = 0; n < 5; n++) { run(s, 5); run(s, 5, BTN_SECONDARY); }
    expect(taps).toBe(1);
    run(s, 180);
    expect(toolReady(p, 1)).toBe(true);
    run(s, 1, BTN_SECONDARY);
    expect(taps).toBe(2);
    expect(toolWait('trap', 1, 100)).toBeCloseTo(1.5);
  });
  it('can be held for something else, also while it recharges, and then does not tap', () => {
    const s = start(), p = s.players[0]!;
    run(s, 2, BTN_SECONDARY);
    run(s, 2);
    expect([taps, held]).toEqual([1, 0]);
    busy = true;
    run(s, 60, BTN_SECONDARY);
    expect([taps, held]).toEqual([1, 60]);
    expect(p.mend).toBeGreaterThan(0.9);
    run(s, 1);
    expect(p.mend).toBe(0);
  });
  it('is let go by whoever hops away', () => {
    const s = start(), p = s.players[0]!;
    busy = true;
    run(s, 10, BTN_SECONDARY);
    p.buttons = BTN_SECONDARY;
    s.step([{ mx: 1, my: 0, buttons: BTN_SECONDARY | BTN_ABILITY1 }]);
    run(s, 3, BTN_SECONDARY);
    expect(p.mend).toBe(0);
  });
  it('only fits the character that starts with it', () => {
    for (const char of Object.keys(CHARACTERS) as CharacterId[]) expect([fits(char, 0, 'trap'), fits(char, 1, 'trap')], char).toEqual([false, char === 'builder']);
  });
});
