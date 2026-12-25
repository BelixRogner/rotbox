/** Builder: see CHARACTERS in content.ts */
import type { Kit } from './types';
import { addUnit, addZone } from '../units';

export const builder: Kit = {
  abilities: {
    wall(sim, p, _tier, power) {
      addUnit(sim, p, 'wall', p.x + Math.cos(p.face) * 50, p.y + Math.sin(p.face) * 50, power);
    },
    trap(sim, p, _tier, power) {
      addZone(sim, p, 'spikes', p.x, p.y, power);
    },
  },
};
