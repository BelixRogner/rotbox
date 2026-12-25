/** Necromancer: see CHARACTERS in content.ts */
import type { Kit } from './types';
import { addUnit } from '../units';

export const necromancer: Kit = {
  abilities: {
    wraith(_sim, p) {
      p.dash = 0.17;
      p.invuln = Math.max(p.invuln, 0.3);
    },
    raise(sim, p, _tier, power) {
      addUnit(sim, p, 'skeleton', p.x + Math.cos(p.face) * 40, p.y + Math.sin(p.face) * 40, power);
    },
  },
};
