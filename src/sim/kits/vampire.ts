/** Vampire: see CHARACTERS in content.ts */
import type { Kit } from './types';
import { SOURCE } from '../tally';

export const vampire: Kit = {
  abilities: {
    bats(_sim, p) {
      p.dash = 0.2;
      p.invuln = Math.max(p.invuln, 0.35);
    },
    bloodnova(sim, p, _tier, power) {
      sim.forNear(p.x, p.y, 150, (i) => sim.hurtZombie(i, sim.damageOf(p, 20 * power, 'other'), 0, 0, p.id, false, false, SOURCE.bloodnova));
    },
  },
};
