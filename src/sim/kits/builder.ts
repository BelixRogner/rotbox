/** Builder: see CHARACTERS in content.ts */
import type { Kit } from './types';
import { MASON, TRAPS, ZOMBIES, ZONES, unit } from '../content';
import { TILE, wallSpot } from '../map';
import { PLAYER_RADIUS, TICK, type Player, type Sim } from '../sim';
import { addUnit, addZone, reaches, type Unit } from '../units';

/** Nothing is ever built into something solid, a barrel, a player or another building site */
function free(sim: Sim, x: number, y: number, self?: Unit): boolean {
  if (sim.map.isSolid(x, y)) return false;
  const inside = (o: { x: number; y: number }, pad: number) => Math.abs(o.x - x) < TILE / 2 + pad && Math.abs(o.y - y) < TILE / 2 + pad;
  if (sim.barrels.some((b) => inside(b, 10))) return false;
  if (sim.players.some((p) => p.alive && inside(p, PLAYER_RADIUS - 1))) return false;
  return !sim.units.some((u) => u !== self && (unit(u.kind).becomes ? inside(u, 0) : unit(u.kind).solid && reaches(u, x, y, TILE / 2 - 1)));
}

/** Where the next piece of wall would go, and whether it can be built there */
export function plan(sim: Sim, p: Player): { x: number; y: number; ok: boolean } {
  const { x, y } = wallSpot(p.x, p.y, p.face, PLAYER_RADIUS);
  const have = sim.units.filter((u) => u.owner === p.id && (u.kind === 'wall' || u.kind === 'site')).length;
  return { x, y, ok: have < unit('wall').limit && free(sim, x, y) };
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

/** The time of a building site is up: it becomes a wall, but waits while somebody stands in it */
export function finish(sim: Sim, u: Unit): void {
  // One piece after the other. One that waits for somebody to step out does not hold up the next.
  if (sim.units.find((o) => o.kind === 'site' && o.owner === u.owner && o.life > TICK * 1.5) !== u && u.life > TICK * 1.5) { u.life += TICK; return; }
  if (u.life > 0) return;
  u.life = TICK;
  if (!free(sim, u.x, u.y, u)) return;
  u.kind = 'wall';
  u.life = 0;
  const cx = Math.cos(u.face), cy = Math.sin(u.face), upright = Math.abs(cx) >= Math.abs(cy);
  shove(sim, u.x, u.y, upright ? Math.sign(cx) || 1 : 0, upright ? 0 : Math.sign(cy));
}

const traps = (sim: Sim, p: Player) => sim.zones.filter((z) => z.kind === 'spikes' && z.owner === p.id);
const underfoot = (sim: Sim, p: Player) => traps(sim, p).find((z) => Math.hypot(z.x - p.x, z.y - p.y) < z.r);

export const builder: Kit = {
  abilities: {
    wall(sim, p, _tier, power) {
      const s = plan(sim, p);
      if (s.ok) addUnit(sim, p, 'site', s.x, s.y, power);
    },
    trap(sim, p, _tier, power) {
      if (sim.replica) return;
      const old = underfoot(sim, p);
      if (!old) { addZone(sim, p, 'spikes', p.x, p.y, power); return; }
      old.life = ZONES.spikes.life;
      old.power = Math.max(old.power, power);
    },
  },
  recasts: {
    // As many as there may be: the key does nothing, and costs nothing
    trap: (sim, p) => traps(sim, p).length >= TRAPS && !underfoot(sim, p),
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
