/** Knight: see CHARACTERS in content.ts */
import type { Kit } from './types';

export const knight: Kit = {
  abilities: {
    bash(_sim, p) {
      p.dash = 0.16;
      p.invuln = Math.max(p.invuln, 0.25);
    },
    taunt(sim, p) {
      void sim; void p;
    },
  },
};
