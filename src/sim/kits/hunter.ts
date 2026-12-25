/** Hunter: see CHARACTERS in content.ts */
import type { Kit } from './types';
import { addUnit, addZone } from '../units';

export const hunter: Kit = {
  abilities: {
    leap(sim, p, _tier, power) {
      p.dash = 0.17;
      p.invuln = Math.max(p.invuln, 0.3);
      addZone(sim, p, 'caltrops', p.x, p.y, power);
    },
    sic(sim, p, _tier, power) {
      addUnit(sim, p, 'dog', p.x + Math.cos(p.face) * 30, p.y + Math.sin(p.face) * 30, power);
    },
  },
};
