/** Builder: see CHARACTERS in content.ts */
import type { Kit } from './types';
import { MASON, WALL, ZOMBIES, unit } from '../content';
import { TILE, wallSpots } from '../map';
import { PLAYER_RADIUS, TICK, type Player, type Sim } from '../sim';
import { addUnit, addZone, reaches, type Unit } from '../units';

/** Nothing is ever built into something solid, a barrel or a player */
function free(sim: Sim, x: number, y: number): boolean {
  if (sim.map.isSolid(x, y)) return false;
  const inside = (o: { x: number; y: number }, pad: number) => Math.abs(o.x - x) < TILE / 2 + pad && Math.abs(o.y - y) < TILE / 2 + pad;
  if (sim.barrels.some((b) => inside(b, 10))) return false;
  if (sim.players.some((p) => p.alive && inside(p, PLAYER_RADIUS - 1))) return false;
  return !sim.units.some((u) => unit(u.kind).solid && reaches(u, x, y, TILE / 2 - 1));
}

/** Zombies standing where a block went up are shoved to its far side */
function shove(sim: Sim, x: number, y: number, dx: number, dy: number): void {
  const out = TILE / 2 + 16;
  sim.forNear(x, y, TILE / 2, (i) => {
    const zx = sim.zx[i]!, zy = sim.zy[i]!;
    if (Math.abs(zx - x) > TILE / 2 + 8 || Math.abs(zy - y) > TILE / 2 + 8) return;
    sim.map.collide(dx ? x + dx * out : zx, dy ? y + dy * out : zy, 14);
    sim.zx[i] = sim.map.ox;
    sim.zy[i] = sim.map.oy;
  });
}

function besieged(sim: Sim, u: Unit): boolean {
  let found = false;
  sim.forNear(u.x, u.y, unit(u.kind).radius * 1.5, (i) => { found ||= reaches(u, sim.zx[i]!, sim.zy[i]!, ZOMBIES[sim.ztype[i]!]!.radius + 6); });
  return found;
}

function build(sim: Sim, p: Player, power: number): void {
  if (sim.replica) return;
  for (const s of wallSpots(p.x, p.y, p.face, PLAYER_RADIUS, WALL.width)) {
    if (!free(sim, s.x, s.y)) continue;
    if (addUnit(sim, p, 'wall', s.x, s.y, power)) shove(sim, s.x, s.y, s.dx, s.dy);
  }
}

export const builder: Kit = {
  abilities: {
    wall(sim, p, _tier, power) {
      build(sim, p, power);
    },
    trap(sim, p, _tier, power) {
      addZone(sim, p, 'spikes', p.x, p.y, power);
    },
  },
  // Mason: what stands close by slowly repairs itself, but not while a zombie is at it
  step(sim, p) {
    if (sim.replica || sim.tick % 15) return;
    for (const u of sim.units)
      if (u.owner === p.id && u.hp < u.max && unit(u.kind).solid && Math.hypot(u.x - p.x, u.y - p.y) < MASON.range && !besieged(sim, u))
        u.hp = Math.min(u.max, u.hp + u.max * MASON.perSecond * TICK * 15);
  },
  // A hammer on an own structure mends it, though nothing helps once the zombies are furious
  mend(sim, p, u, def) {
    if (def.cat !== 'heavy' || !unit(u.kind).solid || u.hp >= u.max) return;
    const calm = 1 - sim.fury;
    if (!calm) return;
    u.hp = Math.min(u.max, u.hp + u.max * MASON.hammer * def.cooldown * calm);
    const d = Math.hypot(u.x - p.x, u.y - p.y) || 1, near = Math.min(d / 2, unit(u.kind).radius);
    sim.events.push({ t: 'mend', x: u.x - ((u.x - p.x) / d) * near, y: u.y - ((u.y - p.y) / d) * near });
  },
};
