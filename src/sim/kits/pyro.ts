/** Pyro: see CHARACTERS in content.ts */
import { FIRE, ZONES } from '../content';
import type { Kit } from './types';
import { addZone } from '../units';
import { TICK, type Player, type Sim } from '../sim';

/** A patch of the trail behind a fire dash */
function scorch(sim: Sim, p: Player): void {
  const { tier } = p.abilities[0], z = addZone(sim, p, 'trail', p.x, p.y, 1 + 0.45 * (tier - 1));
  if (z) z.life += FIRE.trailPerTier * (tier - 1);
}

export const pyro: Kit = {
  fireproof: FIRE.proof,
  deal: (sim, _p, i, damage) => (sim.zburn[i]! > 0 ? damage * FIRE.bonus : damage),
  abilities: {
    // The trail is laid in steps, as long as the dash lasts
    firedash(sim, p, tier, power) {
      p.dash = FIRE.dash + FIRE.dashPerTier * (tier - 1);
      p.invuln = Math.max(p.invuln, p.dash + 0.12);
      addZone(sim, p, 'trail', p.x, p.y, power);
    },
    inferno(sim, p, tier, power) {
      const z = addZone(sim, p, 'nova', p.x, p.y, power);
      if (z) z.life = ZONES.nova.life + FIRE.novaPerTier * (tier - 1);
      // Right around the feet it keeps burning
      addZone(sim, p, 'fire', p.x, p.y, power);
    },
  },
  steps: {
    firedash(sim, p) {
      if (p.dash <= 0) return;
      // Every other tick is every 27 units of the dash, and where it ends
      if (sim.tick % 2 === 0 || p.dash <= TICK) scorch(sim, p);
    },
  },
};
