/** Medic: see CHARACTERS in content.ts */
import {
  BEDSIDE, DEFIB, MEDKIT_HEAL, PACK, REVIVE, ZONES, abilityCooldown, byTier, medkitShare, reviveHealth, reviveSeconds,
} from '../content';
import { BTN_ABILITY2, BTN_ALL, PLAYER_RADIUS, TICK, type Player, type Sim } from '../sim';
import { SOURCE } from '../tally';
import { addZone, type Zone } from '../units';
import type { Kit } from './types';

/** Those of the same team who are down and can be brought back */
export const fallen = (sim: Sim, p: Player): Player[] => sim.players.filter((o) => !o.alive && !o.gone && o.team === p.team);

/** The closest of them within reach */
export function patient(sim: Sim, p: Player): Player | null {
  const away = (o: Player) => Math.hypot(o.x - p.x, o.y - p.y);
  return fallen(sim, p).filter((o) => away(o) <= REVIVE.reach).sort((a, b) => away(a) - away(b))[0] ?? null;
}
/** A zombie is too close to this place to revive anybody */
export function crowded(sim: Sim, at: { x: number; y: number }): boolean {
  let near = false;
  sim.forNear(at.x, at.y, REVIVE.clear, () => { near = true; });
  return near;
}

function interrupt(sim: Sim, p: Player): void {
  p.mend = 0;
  p.abilityCd[1] = Math.max(p.abilityCd[1], REVIVE.retry);
  sim.events.push({ t: 'interrupted', player: p.id });
}

function revive(sim: Sim, p: Player, o: Player): void {
  const { id, tier } = p.abilities[1];
  p.mend = 0;
  p.abilityCd[1] = abilityCooldown(id, tier, p.stats.cooldown);
  p.round.revived++;
  sim.countUse(p, SOURCE.defib);
  Object.assign(o, { alive: true, hp: o.stats.maxHp * reviveHealth(tier), invuln: REVIVE.invuln, px: o.x, py: o.y, kx: 0, ky: 0, dash: 0, mend: 0 });
  // What is held down at that moment must not shoot or throw right away
  o.buttons = BTN_ALL;
  sim.events.push({ t: 'revived', player: o.id });
}

/** The first friend in need who steps on a first aid pack uses it up. Server and local games only. */
export function pickUp(sim: Sim, z: Zone): void {
  const team = sim.players[z.owner]!.team;
  const o = sim.players.find((q) => q.alive && q.team === team && q.hp < q.stats.maxHp * PACK.full && Math.hypot(q.x - z.x, q.y - z.y) <= z.r + PLAYER_RADIUS);
  if (!o) return;
  const hp = o.hp;
  o.hp = Math.min(o.stats.maxHp, hp + ZONES.medpack.heals * z.power * (o.id === z.owner ? PACK.self : 1) * (medkitShare(o.char) / MEDKIT_HEAL));
  o.round.medkit += o.hp - hp;
  z.life = 0;
  sim.events.push({ t: 'healed', player: o.id, hp: o.hp - hp });
}

export const medic: Kit = {
  abilities: {
    medpack(sim, p, _tier, power) {
      if (sim.replica) return;
      sim.map.collide(p.x + Math.cos(p.face) * PACK.throw, p.y + Math.sin(p.face) * PACK.throw, PLAYER_RADIUS);
      addZone(sim, p, 'medpack', sim.map.ox, sim.map.oy, power);
    },
    defib(sim, p, tier, power) {
      if (sim.replica) return;
      const radius = byTier(DEFIB.radius, DEFIB.perTier, tier), damage = sim.damageOf(p, DEFIB.damage * power, 'other');
      sim.forNear(p.x, p.y, radius, (i) => {
        const a = Math.atan2(sim.zy[i]! - p.y, sim.zx[i]! - p.x);
        sim.zstun[i] = Math.max(sim.zstun[i]!, DEFIB.stun * power);
        sim.zstate[i] = 0;
        sim.hurtZombie(i, damage, Math.cos(a) * DEFIB.knock, Math.sin(a) * DEFIB.knock, p.id, false, false, SOURCE.defib);
      });
      for (const o of sim.players) if (o.alive && Math.hypot(o.x - p.x, o.y - p.y) < radius + PLAYER_RADIUS) sim.strike(o, p.id, damage, p.x, p.y);
    },
  },
  recasts: {
    // Next to somebody who is down the key revives instead, as long as it is held
    defib(sim, p) {
      const o = patient(sim, p);
      if (!o) return false;
      if (p.abilityCd[1] > 0) return true;
      // Only the server knows for sure where the zombies are
      if (!sim.replica && (crowded(sim, p) || crowded(sim, o))) { sim.events.push({ t: 'interrupted', player: p.id }); return true; }
      p.mend = TICK;
      return true;
    },
  },
  steps: {
    defib(sim, p, input) {
      if (p.mend <= 0) return;
      const o = patient(sim, p), full = reviveSeconds(p.abilities[1].tier);
      if (!o || !(input.buttons & BTN_ABILITY2)) { p.mend = 0; return; }
      p.mend = Math.min(full, p.mend + TICK);
      if (sim.replica) return;
      if (crowded(sim, p) || crowded(sim, o)) { interrupt(sim, p); return; }
      if (p.mend >= full - TICK / 2) revive(sim, p, o);
    },
  },
  step(sim, p) {
    if (sim.replica) return;
    for (const o of sim.players) {
      if (o === p || !o.alive || o.team !== p.team || Math.hypot(o.x - p.x, o.y - p.y) > BEDSIDE.range) continue;
      const hp = o.hp;
      o.hp = Math.min(o.stats.maxHp, hp + BEDSIDE.heal * TICK);
      o.round.regen += o.hp - hp;
    }
  },
  hurt(sim, p, damage) {
    if (p.mend > 0) interrupt(sim, p);
    return damage;
  },
  speed: (_sim, p) => (p.mend > 0 ? 0 : 1),
  bot: (_sim, p) => (p.mend > 0 ? BTN_ABILITY2 : 0),
};
