/** Ninja: see CHARACTERS in content.ts */
import type { Kit } from './types';
import { addUnit } from '../units';

export const ninja: Kit = {
  abilities: {
    clone(sim, p, _tier, power) {
      addUnit(sim, p, 'decoy', p.x, p.y, power);
    },
  },
};
