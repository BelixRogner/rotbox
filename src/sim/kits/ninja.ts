/** Ninja: see CHARACTERS in content.ts */
import { BACKSTAB, CLONE, Z_BOSS, abilityPower, unit, zombieHpScale, type UnitKind } from '../content';
import { foes } from '../duel';
import { SOURCE } from '../tally';
import { PLAYER_RADIUS, angleDiff, moving, type Sim } from '../sim';
import { addUnit, type Unit } from '../units';
import type { Kit } from './types';

export const isClone = (kind: UnitKind) => kind === 'decoy' || kind === 'double';

/** The clone bursts: everybody around is hurt, thrown back and stunned */
function burst(sim: Sim, u: Unit): void {
  const p = sim.players[u.owner]!, dmg = sim.damageOf(p, CLONE.damage * u.power, 'other');
  sim.forNear(u.x, u.y, CLONE.radius, (i) => {
    const a = Math.atan2(sim.zy[i]! - u.y, sim.zx[i]! - u.x), boss = sim.ztype[i] === Z_BOSS;
    sim.zstun[i] = Math.max(sim.zstun[i]!, CLONE.stun * u.power * (boss ? 0.35 : 1));
    sim.zstate[i] = 0;
    sim.hurtZombie(i, dmg * zombieHpScale(sim.wave), Math.cos(a) * CLONE.knock, Math.sin(a) * CLONE.knock, u.owner, false, false, SOURCE.clone);
  });
  for (const o of sim.players) if (Math.hypot(o.x - u.x, o.y - u.y) < CLONE.radius + PLAYER_RADIUS) sim.strike(o, u.owner, dmg, u.x, u.y, { source: SOURCE.clone, knock: CLONE.knock, stun: CLONE.stun * u.power });
}

export const ninja: Kit = {
  abilities: {
    clone(sim, p, tier) {
      if (sim.replica) return;
      // A clone that has been swapped with does not count for the limit of its kind, so it is replaced here
      const old = sim.units.find((u) => u.owner === p.id && u.kind === 'double');
      if (old) { sim.units = sim.units.filter((u) => u !== old); burst(sim, old); }
      addUnit(sim, p, 'decoy', p.x, p.y, abilityPower(tier));
    },
  },
  /**
   * Swaps places with the clone, once per clone. Only reads the player and the units, so the prediction gets the same
   * place as the server. The clone itself is moved by the server alone.
   */
  recasts: {
    clone(sim, p) {
      if (moving(p)) return false;
      const u = sim.units.find((o) => o.owner === p.id && o.kind === 'decoy' && o.life > 0.25);
      if (!u) return false;
      const x = p.x, y = p.y;
      p.x = p.px = u.x; p.y = p.py = u.y;
      p.kx = p.ky = 0;
      p.invuln = Math.max(p.invuln, CLONE.invuln);
      if (!sim.replica) {
        u.x = u.px = x; u.y = u.py = y; u.face = p.face;
        u.kind = 'double';
      }
      // strength 1: not a new cast but the swap, x and y are where it began
      sim.events.push({ t: 'ability', player: p.id, id: 'clone', x, y, strength: 1 });
      return true;
    },
  },
  ends: { decoy: burst, double: burst },
  melee(sim, p, def, { x, y, face, r, factor }, damage) {
    if (def.cat !== 'blade') return 1;
    const a = Math.atan2(y - p.y, x - p.x), reach = BACKSTAB.busy + r;
    const stab = (p.ambush > 0 && p.abilities[0].id === 'vanish')
      // It looks away from the ninja
      || Math.abs(angleDiff(face, a)) < BACKSTAB.angle
      || sim.units.some((u) => isClone(u.kind) && !foes(sim.players[u.owner]!, p) && Math.hypot(u.x - x, u.y - y) < reach + unit(u.kind).radius);
    if (!stab) return 1;
    sim.events.push({ t: 'stab', x, y, a, dmg: damage * factor });
    return factor;
  },
};
