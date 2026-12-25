import { weapon, type AbilityId, type ItemId, type WeaponId } from '../../../src/sim/content';
import { WORLD_H, WORLD_W } from '../../../src/sim/map';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, type Sim } from '../../../src/sim/sim';
import type { Strategy } from '../types';

interface Vec { x: number; y: number }
type Move = (sim: Sim, near: Vec | null) => Vec;
type Shop = (sim: Sim) => void;

const CX = WORLD_W / 2, CY = WORLD_H / 2;
const unit = (x: number, y: number): Vec => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };

/** Vector from the player to the nearest zombie */
function nearest(sim: Sim): Vec | null {
  const p = sim.players[0]!;
  let best = 1e9, v: Vec | null = null;
  for (let i = 0; i < sim.zn; i++) {
    if (sim.zrise[i]! > 0) continue;
    const x = sim.zx[i]! - p.x, y = sim.zy[i]! - p.y, d = Math.hypot(x, y);
    if (d < best) { best = d; v = { x, y }; }
  }
  return v;
}

const stand: Move = () => ({ x: 0, y: 0 });
/** Circle around the middle of the arena */
const circle = (radius: number): Move => (sim) => {
  const p = sim.players[0]!, a = Math.atan2(p.y - CY, p.x - CX) + 0.5;
  return unit(CX + Math.cos(a) * radius - p.x, CY + Math.sin(a) * radius - p.y);
};
/** Small circle wherever the player happens to be */
const wheel = (rate: number): Move => (sim) => unit(Math.cos(sim.time * rate), Math.sin(sim.time * rate));
/** Laps along the wall */
const laps = (m: number): Move => (sim) => {
  const p = sim.players[0]!, near = m + 40;
  if (p.y < near && p.x < WORLD_W - near) return unit(1, (m - p.y) / 60);
  if (p.x > WORLD_W - near && p.y < WORLD_H - near) return unit((WORLD_W - m - p.x) / 60, 1);
  if (p.y > WORLD_H - near && p.x > near) return unit(-1, (WORLD_H - m - p.y) / 60);
  if (p.x < near) return unit((m - p.x) / 60, -1);
  return { x: 0, y: -1 };
};
const backAndForth = (seconds: number): Move => (sim) => ({ x: Math.floor(sim.time / seconds) % 2 ? -1 : 1, y: 0 });
/** Away from the nearest zombie, a little towards the middle */
const flee = (pull: number, dist = 1e9): Move => (sim, n) => {
  const p = sim.players[0]!, c = { x: ((CX - p.x) / CX) * pull, y: ((CY - p.y) / CY) * pull };
  if (!n || Math.hypot(n.x, n.y) > dist) return { x: 0, y: 0 };
  const u = unit(n.x, n.y);
  return unit(c.x - u.x, c.y - u.y);
};

/** Away from all zombies nearby, closer ones count more */
const crowd = (reach: number, pull: number): Move => (sim) => {
  const p = sim.players[0]!;
  let x = 0, y = 0;
  for (let i = 0; i < sim.zn; i++) {
    const dx = p.x - sim.zx[i]!, dy = p.y - sim.zy[i]!, d = Math.hypot(dx, dy) || 1, w = Math.max(0, 1 - d / reach);
    x += (dx / d) * w * w; y += (dy / d) * w * w;
  }
  if (Math.hypot(x, y) < 0.02) return { x: 0, y: 0 };
  return unit(x + ((CX - p.x) / CX) * pull, y + ((CY - p.y) / CY) * pull);
};

type Want = WeaponId | AbilityId | ItemId;
/** Heal below 70 %, then buy whatever is on the list, most wanted first, reroll with money to spare */
const list = (wants: readonly Want[], main?: WeaponId, rerolls = 3): Shop => (sim) => {
  const p = sim.players[0]!;
  for (let guard = 0; guard < 60; guard++) {
    if (p.hp < p.stats.maxHp * 0.7 && sim.buy(0, 0)) continue;
    let pick = -1, rank = 1e9;
    p.offers.forEach((o, i) => {
      if (o.kind === 'medkit' || o.sold || o.price > p.money) return;
      if (o.kind === 'weapon' && o.id !== main && (p.weapons[0].id === main || weapon(o.id).price <= weapon(p.weapons[0].id).price)) return;
      const r = o.id === main ? -1 : wants.indexOf(o.id);
      if ((r >= 0 || o.id === main) && r < rank) { rank = r; pick = i; }
    });
    if (pick >= 0) { if (!sim.buy(0, pick, 0)) break; continue; }
    if (p.money < sim.rerollPrice(p) * rerolls || !sim.reroll(0)) break;
  }
};

const make = (name: string, idea: string, move: Move, shop: Shop, autoAim = true, tap = BTN_ABILITY1 | BTN_ABILITY2): Strategy => ({
  name, idea, autoAim,
  create: () => ({
    decide(sim) {
      const n = nearest(sim), m = move(sim, n);
      return { mx: m.x, my: m.y, aim: !autoAim && n ? Math.atan2(n.y, n.x) : undefined, buttons: BTN_PRIMARY | tap };
    },
    shop,
  }),
});

const TANK: Want[] = ['exo', 'vest', 'plate', 'heart', 'leech', 'plaster', 'steak', 'gunpowder', 'scope', 'coffee'];
const tank = list(TANK), rifleTank = list(TANK, 'rifle');
const BUY = 'Heal below 70 %, then armour, health, lifesteal and regeneration, only then damage.';

const strategies: Strategy[] = [
  make('lazy-stand', 'Stand still, hold fire. ' + BUY, stand, tank),
  make('lazy-circle', 'Run in a big circle around the middle, hold fire. ' + BUY, circle(550), tank),
  make('lazy-wheel', 'Keep turning the stick slowly, hold fire. ' + BUY, wheel(0.5), tank),
  make('lazy-laps', 'Run laps along the wall, hold fire. ' + BUY, laps(60), tank),
  make('lazy-back-and-forth', 'Three seconds left, three seconds right, hold fire. ' + BUY, backAndForth(3), tank),
  make('lazy-flee-nearest', 'Walk away from the nearest zombie within 470, otherwise stand, hold fire. ' + BUY, flee(0.4, 470), tank),
  make('lazy-crowd', 'Walk away from where the zombies are, hold fire, press both abilities all the time. ' + BUY + ' Only gun: rifle.', crowd(400, 1), rifleTank),
  make('lazy-crowd-hand', 'Like lazy-crowd, but aim by hand at the nearest zombie.', crowd(400, 1), rifleTank, false),
  make('lazy-crowd-pistol', 'Like lazy-crowd, but never buy a weapon.', crowd(400, 1), tank),
];
export default strategies;
