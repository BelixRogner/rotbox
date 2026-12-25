/** Necromancer: see CHARACTERS in content.ts */
import { raiseMost, RAISE, SOULS, WRAITH, unit, wraithSeconds } from '../content';
import { BTN_ABILITY1, TICK } from '../sim';
import { addUnit } from '../units';
import type { Kit } from './types';

export const necromancer: Kit = {
  abilities: {
    wraith(_sim, p, tier) {
      p.form = wraithSeconds(tier);
      p.invuln = Math.max(p.invuln, p.form);
    },
    raise(sim, p, tier, power) {
      const n = Math.min(raiseMost(tier), Math.max(1, p.souls));
      p.souls = 0;
      for (let k = 0; k < n; k++) {
        const a = p.face + (k / n) * Math.PI * 2;
        addUnit(sim, p, 'skeleton', p.x + Math.cos(a) * RAISE.ring, p.y + Math.sin(a) * RAISE.ring, power);
      }
      if (tier >= RAISE.colossusTier) addUnit(sim, p, 'colossus', p.x + Math.cos(p.face) * RAISE.ring * 1.5, p.y + Math.sin(p.face) * RAISE.ring * 1.5, power);
    },
  },
  steps: {
    wraith(sim, p, _input, pressed) {
      if (p.form <= 0) return;
      // Not on the tick the key started it
      const started = p.form === wraithSeconds(p.abilities[0].tier);
      p.form = pressed & BTN_ABILITY1 && !started ? 0 : Math.max(0, p.form - TICK);
      // What was left of the protection ends with the form
      if (p.form <= 0) { p.invuln = Math.min(p.invuln, 0.25); return; }
      if (sim.replica) return;
      for (const u of sim.units) {
        if (u.owner !== p.id || unit(u.kind).source !== 'raise' || Math.hypot(u.x - p.x, u.y - p.y) > WRAITH.healRange) continue;
        u.hp = Math.min(u.max, u.hp + u.max * WRAITH.heal * TICK);
      }
    },
  },
  reap(_sim, p, x, y) {
    if (p.char === 'necromancer' && Math.hypot(p.x - x, p.y - y) <= SOULS.range) p.souls = Math.min(SOULS.max, p.souls + 1);
  },
};
