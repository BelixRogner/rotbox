/**
 * How computer players bring back a fallen friend: when the medic dares to begin, and who is to be covered meanwhile.
 * The rules of reviving are in kits/medic.ts, these are only the thoughts of the bots. Reads the simulation, never changes it.
 */
import { RESCUE, REVIVE, ZOMBIES, Z_BOSS, Z_BRUTE, Z_SPITTER } from './content';
import { fallen } from './kits/medic';
import { visible, type Player, type Sim } from './sim';

type Point = { x: number; y: number };
const away = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** The friend this medic can bring back soonest. null for everybody else, and while the defibrillator recharges. */
export function charge(sim: Sim, p: Player): Player | null {
  if (!p.alive || p.abilities[1].id !== 'defib' || p.abilityCd[1] > RESCUE.ready) return null;
  let best: Player | null = null;
  for (const o of fallen(sim, p)) if (!best || away(o, p) < away(best, p)) best = o;
  return best;
}

/** Seconds until zombie i breaks off a rescue at this place, if nobody stops it. Those after somebody else take longer. */
export function arrival(sim: Sim, i: number, medic: Player, at: Point): number {
  const x = sim.zx[i]!, y = sim.zy[i]!, type = sim.ztype[i]!, own = Math.hypot(at.x - x, at.y - y);
  const lured = sim.players.some((o) => o !== medic && o.team === medic.team && visible(o) && Math.hypot(o.x - x, o.y - y) < own);
  let reach = REVIVE.clear + ZOMBIES[type]!.radius;
  // Acid is a hit as well, and a charge covers the last bit in no time
  if (!lured && type === Z_SPITTER) reach = RESCUE.spit;
  if (!lured && (type === Z_BRUTE || type === Z_BOSS)) reach = RESCUE.charge;
  return (Math.max(0, own - reach) / Math.max(1, sim.zspd[i]!)) * (lured && own > REVIVE.clear * 2 ? RESCUE.lured : 1) + Math.max(0, sim.zstun[i]!);
}

/** The zombie that gets to a rescue at this place first, and how many seconds that takes */
export function firstThere(sim: Sim, medic: Player, at: Point): { i: number; seconds: number } {
  let first = -1, seconds = Infinity;
  for (let i = 0; i < sim.zn; i++) {
    if (sim.zhp[i]! <= 0) continue;
    const t = arrival(sim, i, medic, at) + Math.max(0, sim.zrise[i]!);
    if (t < seconds) { seconds = t; first = i; }
  }
  return { i: first, seconds };
}

/** The medic of the team who is reviving somebody or about to, for the others to cover */
export function rescuer(sim: Sim, p: Player): Player | null {
  for (const o of sim.players) {
    if (o === p || o.team !== p.team) continue;
    const down = charge(sim, o);
    if (down && away(down, o) < RESCUE.near) return o;
  }
  return null;
}
