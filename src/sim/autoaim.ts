import { AUTO_AIM } from './content';
import { TICK, angleDiff, type PlayerInput, type Sim } from './sim';

/**
 * Turns a player towards the nearest visible zombie, with a delay and at a limited speed.
 * It fills in the aim of the input instead of being part of the simulation step: online, the server and the
 * prediction then see a normal aim and need to know nothing about zombies. One instance per player.
 */
export class AutoAim {
  private target = -1;
  private wait = 0;

  /** Call once per simulation step. Aiming by hand always wins, without a target the input stays as it is. */
  apply(sim: Sim, pid: number, input: PlayerInput, byHand: boolean): PlayerInput {
    const p = sim.players[pid];
    if (!p?.alive || byHand) { this.target = -1; return input; }
    let near = -1, best: number = AUTO_AIM.range, cur = -1, curDist = 0;
    for (let i = 0; i < sim.zn; i++) {
      if (sim.zhp[i]! <= 0 || sim.zrise[i]! > 0) continue;
      const d = Math.hypot(sim.zx[i]! - p.x, sim.zy[i]! - p.y), mine = sim.zid[i] === this.target;
      if (d >= (mine ? AUTO_AIM.range : best) || !sim.map.lineOfSight(p.x, p.y, sim.zx[i]!, sim.zy[i]!)) continue;
      if (mine) { cur = i; curDist = d; }
      if (d < best) { best = d; near = i; }
    }
    if (near < 0) { this.target = -1; return input; }
    // Stick with a target until another one is clearly closer, otherwise the aim jitters back and forth
    if (cur < 0 || best < curDist * 0.75 - 8) { cur = near; this.target = sim.zid[near]!; this.wait = AUTO_AIM.delay; }
    let face = p.face;
    this.wait -= TICK;
    if (this.wait <= 0) {
      const max = AUTO_AIM.turn * TICK;
      face += Math.max(-max, Math.min(max, angleDiff(Math.atan2(sim.zy[cur]! - p.y, sim.zx[cur]! - p.x), face)));
    }
    return { ...input, ax: Math.cos(face), ay: Math.sin(face) };
  }
}
