import { type ItemId, type WeaponId } from '../../../src/sim/content';
import { WORLD_H as H, WORLD_W as W } from '../../../src/sim/map';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, type Sim } from '../../../src/sim/sim';
import type { Decision, Strategy } from '../types';

type Vec = [number, number];
interface View { near: number; dir: Vec; crowd: Vec; count: number }
type Move = (sim: Sim, view: View) => Vec;

/** What a player sees at a glance: distance and direction of the nearest enemy, and where most of them are */
function glance(sim: Sim): View {
  const p = sim.players[0]!, view: View = { near: 1e9, dir: [0, 0], crowd: [0, 0], count: 0 };
  for (let i = 0; i < sim.zn; i++) {
    if (sim.zrise[i]! > 0) continue;
    const dx = sim.zx[i]! - p.x, dy = sim.zy[i]! - p.y, d = Math.hypot(dx, dy) || 1;
    if (d < view.near) { view.near = d; view.dir = [dx / d, dy / d]; }
    if (d < 400) { view.crowd[0] += dx / d; view.crowd[1] += dy / d; view.count++; }
  }
  return view;
}

const GOOD_ITEMS: ItemId[] = ['gunpowder', 'glass', 'exo', 'leech', 'energy', 'scope', 'coffee', 'heart', 'vest', 'dice', 'plate', 'boots', 'steak', 'plaster'];

/** Heal below 70 %, then the best gun on the list and its upgrades, then items in order, reroll while that costs less than a third of the money */
const shopFor = (guns: WeaponId[], items: ItemId[] | 'any' = GOOD_ITEMS) => (sim: Sim) => {
  const p = sim.players[0]!;
  for (let guard = 0; guard < 200; guard++) {
    if (p.hp < p.stats.maxHp * 0.7 && sim.buy(0, 0)) continue;
    const own = guns.indexOf(p.weapons[0].id);
    const ranks = p.offers.map((o) => {
      if (o.sold || o.price > p.money) return Infinity;
      if (o.kind === 'item') return items === 'any' ? 100 : items.includes(o.id) ? 100 + items.indexOf(o.id) : Infinity;
      const k = o.kind === 'weapon' ? guns.indexOf(o.id) : -1;
      return k < 0 || (own >= 0 && k > own) ? Infinity : k;
    });
    const best = Math.min(...ranks);
    if (best < Infinity && sim.buy(0, ranks.indexOf(best), 0)) continue;
    if (p.money > sim.rerollPrice(p) * 3 && sim.reroll(0)) continue;
    return;
  }
};

/** Hold fire at the nearest enemy, dash when it is close, throw the grenade at a group */
const player = (move: () => Move, shop: (sim: Sim) => void, options: { auto?: boolean; abilities?: boolean } = {}): Strategy['create'] => () => {
  const go = move();
  return {
    shop,
    decide(sim: Sim): Decision {
      const view = glance(sim), [mx, my] = go(sim, view);
      const d: Decision = { mx, my, buttons: view.near < 700 ? BTN_PRIMARY : 0 };
      if (!options.auto && view.near < 1e8) d.aim = Math.atan2(view.dir[1], view.dir[0]);
      if (options.abilities === false) return d;
      if (view.near < 77) d.buttons |= BTN_ABILITY1;
      if (view.near < 260 && view.count >= 3) d.buttons |= BTN_ABILITY2;
      return d;
    },
  };
};

const EDGE = 40;
const CORNERS: Vec[] = [[EDGE, EDGE], [W - EDGE, EDGE], [W - EDGE, H - EDGE], [EDGE, H - EDGE]];

/** Walks towards a point. An obstacle right ahead is passed on the side of the middle. */
function towards(sim: Sim, [gx, gy]: Vec): Vec {
  const p = sim.players[0]!, a = Math.atan2(gy - p.y, gx - p.x);
  const inward = Math.sign(Math.cos(a) * (H / 2 - p.y) - Math.sin(a) * (W / 2 - p.x)) || 1;
  const turns = [0, 1, -1, 2, -2, 3].map((k) => a + (k * inward * Math.PI) / 4);
  const free = turns.find((b) => [35, 70].every((q) => [-14, 14].every((o) =>
    !sim.map.isSolid(p.x + Math.cos(b) * q - Math.sin(b) * o, p.y + Math.sin(b) * q + Math.cos(b) * o)))) ?? a;
  return [Math.cos(free), Math.sin(free)];
}

const wallRun = (distance: number) => (): Move => {
  let corner = 0;
  return (sim, view) => {
    if (view.near > distance) return [0, 0];
    const p = sim.players[0]!, [x, y] = CORNERS[corner]!;
    if (Math.hypot(x - p.x, y - p.y) < 60) corner = (corner + 1) % 4;
    return towards(sim, CORNERS[corner]!);
  };
};

const cornerToCorner = (distance: number) => (): Move => {
  let goal: Vec | null = null;
  return (sim, view) => {
    const p = sim.players[0]!, far = (c: Vec) => Math.hypot(c[0] - p.x, c[1] - p.y);
    if (goal && far(goal) < 60) goal = null;
    if (!goal) {
      if (view.near > distance) return [0, 0];
      const danger = (c: Vec) => ((c[0] - p.x) * view.crowd[0] + (c[1] - p.y) * view.crowd[1]) / far(c);
      goal = CORNERS.filter((c) => far(c) > 80).sort((a, b) => danger(a) - danger(b))[0]!;
    }
    return towards(sim, goal);
  };
};

/** sideways 0 = straight back, 1 = diagonally around the enemy */
const backAway = (sideways: number) => (): Move => (sim, { near, dir: [x, y] }) => {
  if (near > 400) return [0, 0];
  const p = sim.players[0]!;
  let mx = -x - y * sideways, my = -y + x * sideways;
  if ((p.x < 75 && mx < 0) || (p.x > W - 75 && mx > 0)) { mx = 0; my = Math.sign(my || H / 2 - p.y); }
  if ((p.y < 75 && my < 0) || (p.y > H - 75 && my > 0)) { my = 0; mx = Math.sign(mx || W / 2 - p.x); }
  return [mx, my];
};

const camp = (): Move => (sim) => {
  const p = sim.players[0]!, dx = 14 - p.x, dy = 14 - p.y, d = Math.hypot(dx, dy);
  return d < 12 ? [0, 0] : [dx / Math.max(d, 40), dy / Math.max(d, 40)];
};

const pistol = shopFor(['pistol']), guns = shopFor(['minigun', 'rifle', 'smg']);
const strategies: Strategy[] = [
  { name: 'pos-wall-run', idea: 'Run along the outer wall, always the same way round, stop while nobody is near, shoot at the nearest enemy, keep the pistol and buy good items.',
    create: player(wallRun(560), pistol) },
  { name: 'pos-wall-run-any-item', idea: 'The same wall run, but buy pistol upgrades and simply every item.', create: player(wallRun(560), shopFor(['pistol'], 'any')) },
  { name: 'pos-wall-run-auto-aim', idea: 'The same wall run with automatic aiming, stopping a bit earlier, and buying minigun, rifle or SMG.', autoAim: true,
    create: player(wallRun(500), guns, { auto: true }) },
  { name: 'pos-wall-run-no-abilities', idea: 'The same wall run without ever using dash or grenade.', create: player(wallRun(560), pistol, { abilities: false }) },
  { name: 'pos-wall-run-nonstop', idea: 'The same wall run without ever stopping.', create: player(wallRun(Infinity), guns) },
  { name: 'pos-corner-to-corner', idea: 'Stand in a corner and shoot, when somebody gets near run to the corner with the fewest enemies on the way.', create: player(cornerToCorner(350), guns) },
  { name: 'pos-back-away', idea: 'Walk backwards away from the nearest enemy while shooting at it.', create: player(backAway(0), guns) },
  { name: 'pos-back-away-diagonal', idea: 'Walk diagonally backwards around the nearest enemy while shooting at it.', create: player(backAway(1), guns) },
  { name: 'pos-corner-camp', idea: 'Stand in a corner with automatic aiming and never leave.', autoAim: true, create: player(camp, guns, { auto: true }) },
];
export default strategies;
