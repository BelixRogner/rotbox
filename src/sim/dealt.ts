/** What players do to zombies, for the numbers above them. Fast hits of the same kind on the same zombie are added up for a moment. */
import { TICK, type Sim } from './sim';

/** 0 = an ordinary hit, 1 = critical, 2 = from behind, 3 = fire */
export type HitKind = 0 | 1 | 2 | 3;
export interface Dealt { player: number; x: number; y: number; dmg: number; how: HitKind; due: number; dead: boolean }

/** Seconds between two numbers of a kind above the same zombie. Fire bites all the time. The first one comes at once. */
const WAIT = [0.25, 0.25, 0.25, 0.5];
/** Seconds until what was too little for a number is forgotten */
const STALE = 2;
/** Only used in functions, because this file may be loaded before sim.ts */
const ticks = (seconds: number) => Math.round(seconds / TICK);

/** A hit on zombie i, after its health has gone down */
export function noteHit(sim: Sim, i: number, player: number, dmg: number, how: HitKind): void {
  if (!sim.players[player]) return;
  const key = (sim.zid[i]! * 8 + player) * 4 + how, before = sim.dealt.get(key);
  sim.dealt.set(key, { player, how, x: sim.zx[i]!, y: sim.zy[i]!, dmg: dmg + (before?.dmg ?? 0), due: before?.due ?? sim.tick, dead: sim.zhp[i]! <= 0 });
}

export function stepDealt(sim: Sim): void {
  for (const [key, d] of sim.dealt) {
    if (!d.dead && sim.tick < d.due) continue;
    const { player, x, y, how } = d, dmg = Math.round(d.dmg);
    if (dmg > 0) {
      sim.events.push({ t: 'dealt', player, x, y, dmg, how });
      d.dmg = 0;
      d.due = sim.tick + ticks(WAIT[how]!);
    }
    if (d.dead || sim.tick > d.due + ticks(STALE)) sim.dealt.delete(key);
  }
}
