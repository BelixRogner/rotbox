/** Pyro: see CHARACTERS in content.ts */
import { byTier, abilityPower, FIRE, ZONES } from '../content';
import type { Kit } from './types';
import { addZone } from '../units';
import { TICK, type Player, type Sim } from '../sim';

/** A patch of the trail behind a fire dash */
function scorch(sim: Sim, p: Player): void {
  const { tier } = p.abilities[0], z = addZone(sim, p, 'trail', p.x, p.y, abilityPower(tier));
  if (z) z.life = byTier(ZONES.trail.life, FIRE.trailPerTier, tier);
}

export const pyro: Kit = {
  fireproof: FIRE.proof,
  deal: (sim, _p, i, damage) => (sim.zburn[i]! > 0 ? damage * FIRE.bonus : damage),
  abilities: {
    // The trail is laid in step, as long as charge lasts
    firedash(sim, p, tier, power) {
      p.dash = byTier(FIRE.dash, FIRE.dashPerTier, tier);
      p.charge = p.dash;
      p.invuln = Math.max(p.invuln, p.dash + 0.12);
      addZone(sim, p, 'trail', p.x, p.y, power);
    },
    inferno(sim, p, tier, power) {
      const z = addZone(sim, p, 'nova', p.x, p.y, power);
      if (z) z.life = byTier(ZONES.nova.life, FIRE.novaPerTier, tier);
      // Right around the feet it keeps burning
      addZone(sim, p, 'fire', p.x, p.y, power);
    },
  },
  step(sim, p) {
    if (p.charge <= 0) return;
    p.charge = Math.max(0, p.charge - TICK);
    // Every other tick is every 27 units of the dash, and where it ends
    if (sim.tick % 2 === 0 || p.charge === 0) scorch(sim, p);
  },
};
