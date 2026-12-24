import { ABILITIES, weapon } from './content';
import { WORLD_H, WORLD_W } from './map';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, BTN_SECONDARY, type PlayerInput, type Sim } from './sim';

/** Simple computer player for tests, balancing, the menu background demo and disconnected online players. */
export function botInput(sim: Sim, pid: number): PlayerInput {
  const p = sim.players[pid]!;
  if (!p.alive) return { mx: 0, my: 0, buttons: 0 };
  let near = 1e9, nx = 0, ny = 0, fx = 0, fy = 0, crowd = 0;
  for (let i = 0; i < sim.zn; i++) {
    const dx = sim.zx[i]! - p.x, dy = sim.zy[i]! - p.y, d = Math.hypot(dx, dy) || 1;
    if (sim.zrise[i]! <= 0 && d < near) { near = d; nx = dx / d; ny = dy / d; }
    if (d < 230) { const w = (230 - d) / 230; fx -= (dx / d) * w * w; fy -= (dy / d) * w * w; if (d < 130) crowd++; }
  }
  for (const s of sim.shots) {
    const dx = s.x - p.x, dy = s.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d < 120) { fx += (-s.vy / 255) * 0.8; fy += (s.vx / 255) * 0.8; }
  }
  // Away from the walls, back to the middle
  fx += ((WORLD_W / 2 - p.x) / WORLD_W) * 0.9;
  fy += ((WORLD_H / 2 - p.y) / WORLD_H) * 0.9;

  let buttons = 0;
  const ranged = p.weapons.findIndex((w) => weapon(w.id).kind === 'ranged'), melee = p.weapons.findIndex((w) => weapon(w.id).kind === 'melee');
  const slot = near < 75 && melee >= 0 ? melee : ranged >= 0 ? ranged : melee;
  if (near < 480) buttons |= slot === 1 ? BTN_SECONDARY : BTN_PRIMARY;
  // Moving direction is shooting direction: alternate between dodging and turning around
  const flee = near < 170 && sim.tick % 36 < 22;
  const mx = flee || near > 1e8 ? fx : nx, my = flee || near > 1e8 ? fy : ny;
  if (sim.tick % 6 === 0) {
    p.abilities.forEach((a, i) => {
      // A dash or a dive roll gets away, everything else is for crowds
      const escape = a.id === 'dash' || a.id === 'roll';
      if ((escape && flee && near < 60) || (!escape && !flee && crowd >= 3)) buttons |= i ? BTN_ABILITY2 : BTN_ABILITY1;
    });
  }
  const l = Math.hypot(mx, my) || 1;
  return { mx: mx / l, my: my / l, buttons };
}

export function botShop(sim: Sim, pid: number): void {
  const p = sim.players[pid]!;
  for (let guard = 0; guard < 40; guard++) {
    if (p.hp < p.stats.maxHp * 0.7 && sim.buy(pid, 0)) continue;
    const i = p.offers.findIndex((o) => {
      if (o.sold || o.kind === 'medkit' || o.price > p.money) return false;
      if (o.kind === 'weapon') return p.weapons.some((w) => w.id === o.id || (weapon(w.id).kind === weapon(o.id).kind && weapon(w.id).price < weapon(o.id).price));
      if (o.kind === 'ability') return p.abilities.some((a) => a.id === o.id) || ABILITIES[o.id].rarity > 0;
      return true;
    });
    if (i < 0) {
      if (p.money > sim.rerollPrice(p) * 6 && sim.reroll(pid)) continue;
      break;
    }
    const o = p.offers[i]!;
    // A new weapon replaces the one of its kind, which is not the same slot for every character
    const slot = o.kind === 'weapon' ? (p.weapons.findIndex((w) => weapon(w.id).kind === weapon(o.id).kind) === 1 ? 1 : 0) : o.kind === 'ability' ? 1 : 0;
    if (!sim.buy(pid, i, slot)) break;
  }
  sim.setReady(pid, true);
}
