/** Pyro: see CHARACTERS in content.ts */
import type { Kit } from './types';
import { addZone } from '../units';

export const pyro: Kit = {
  abilities: {
    firedash(sim, p, _tier, power) {
      p.dash = 0.17;
      p.invuln = Math.max(p.invuln, 0.3);
      addZone(sim, p, 'fire', p.x, p.y, power);
    },
    inferno(sim, p, _tier, power) {
      for (let n = 0; n < 8; n++) addZone(sim, p, 'fire', p.x + Math.cos(n * 0.785) * 90, p.y + Math.sin(n * 0.785) * 90, power);
    },
  },
};
