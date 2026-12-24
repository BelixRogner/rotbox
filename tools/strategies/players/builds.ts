import { WORLD_H, WORLD_W } from '../../../src/sim/map';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, BTN_SECONDARY, type Offer, type Player, type Sim } from '../../../src/sim/sim';
import type { AbilityId, ItemId, WeaponId } from '../../../src/sim/content';
import type { Decision, Strategy } from '../types';

type Gear = WeaponId | AbilityId | ItemId;
type Near = ReturnType<typeof look>;

interface Build {
  name: string;
  idea: string;
  move: keyof typeof MOVES;
  /** Shopping list, most wanted first. Nothing else is bought, only the weapon furthest left is used. */
  want: readonly Gear[];
  /** Joins the end of the list from wave 6 on */
  later?: readonly Gear[];
  /** Medkits below this share of health */
  heal?: number;
  /** Turn without looking instead of automatic aiming */
  spin?: boolean;
}

const REROLLS = 6, KEEP_MONEY = 10, LATER = 6;
/** Distance from the outer wall while running laps. No obstacle ever stands there. */
const LANE = 85;

function look(sim: Sim, p: Player) {
  const near = { d: 1e9, x: 0, y: 0, fleeX: 0, fleeY: 0 };
  for (let i = 0; i < sim.zn; i++) {
    if (sim.zrise[i]! > 0) continue;
    const x = sim.zx[i]! - p.x, y = sim.zy[i]! - p.y, d = Math.hypot(x, y) || 1;
    if (d < 260) { const w = (1 - d / 260) ** 2 / d; near.fleeX -= x * w; near.fleeY -= y * w; }
    if (d < near.d) { near.d = d; near.x = x / d; near.y = y / d; }
  }
  return near;
}

/** Clockwise along the outer wall */
function lap(p: Player): [number, number] {
  const left = p.x < LANE + 30, right = p.x > WORLD_W - LANE - 30, top = p.y < LANE + 30, bottom = p.y > WORLD_H - LANE - 30;
  if (top && !right) return [1, (LANE - p.y) / 60];
  if (right && !bottom) return [(WORLD_W - LANE - p.x) / 60, 1];
  if (bottom && !left) return [-1, (WORLD_H - LANE - p.y) / 60];
  return [left ? (LANE - p.x) / 60 : 0, -1];
}

const MOVES = {
  /** Laps along the wall while somebody is close, otherwise stand and shoot, or go looking for the last ones */
  lap: (p: Player, near: Near): [number, number] => (near.d < 420 ? lap(p) : near.d > 540 ? [near.x, near.y] : [0, 0]),
  /** Away from everybody close, drawn to the middle */
  away: (p: Player, near: Near): [number, number] => [near.fleeX + (WORLD_W / 2 - p.x) / 2700, near.fleeY + (WORLD_H / 2 - p.y) / 1800],
  stand: (): [number, number] => [0, 0],
};

/** Slot of the weapon that is highest on the list */
function mainSlot(want: readonly Gear[], p: Player): 0 | 1 {
  const rank = (slot: 0 | 1) => { const r = want.indexOf(p.weapons[slot].id); return r < 0 ? 99 : r; };
  return rank(1) < rank(0) ? 1 : 0;
}

function wanted(want: readonly Gear[], p: Player, o: Offer): boolean {
  if (o.sold || o.kind === 'medkit' || !want.includes(o.id)) return false;
  if (o.kind !== 'weapon') return true;
  const main = p.weapons[mainSlot(want, p)].id;
  return o.id === main || !want.includes(main) || want.indexOf(o.id) < want.indexOf(main);
}

function shop(b: Build, sim: Sim): void {
  const p = sim.players[0]!, want = sim.wave >= LATER ? [...b.want, ...(b.later ?? [])] : b.want;
  const rank = (o: Offer) => (o.kind === 'medkit' ? 99 : want.indexOf(o.id));
  while (p.hp < p.stats.maxHp * (b.heal ?? 0.7) && sim.buy(0, 0));
  for (let rolls = 0; ;) {
    const list = p.offers.filter((o) => wanted(want, p, o)).sort((x, y) => rank(x) - rank(y));
    const pick = list.find((o) => o.price <= p.money);
    if (pick) { sim.buy(0, p.offers.indexOf(pick), pick.kind === 'weapon' ? mainSlot(want, p) : 0); continue; }
    // Something wanted but too expensive: save for it
    if (list.length || rolls++ >= REROLLS || p.money - sim.rerollPrice(p) < KEEP_MONEY || !sim.reroll(0)) return;
  }
}

const build = (b: Build): Strategy => ({
  name: `build-${b.name}`, idea: b.idea, autoAim: !b.spin,
  create: () => ({
    shop: (sim) => shop(b, sim),
    decide(sim): Decision {
      const p = sim.players[0]!, near = look(sim, p), [mx, my] = MOVES[b.move](p, near);
      const fire = mainSlot(b.want, p) ? BTN_SECONDARY : BTN_PRIMARY;
      return { mx, my, buttons: near.d < 150 ? fire | BTN_ABILITY1 | BTN_ABILITY2 : fire, ...(b.spin ? { spin: 5 } : {}) };
    },
  }),
});

const TANK: readonly Gear[] = ['plate', 'vest', 'plaster', 'leech'], DAMAGE: readonly Gear[] = ['gunpowder', 'scope'];

const strategies: Strategy[] = [
  build({ name: 'tank-lap', move: 'lap', want: ['pistol', ...TANK], later: DAMAGE,
    idea: 'Run laps along the wall, buy only pistol upgrades, plates, vests, plasters and leeches, from wave 6 also gunpowder and scopes.' }),
  build({ name: 'tank-lap-rifle', move: 'lap', want: ['rifle', ...TANK], later: DAMAGE, idea: 'The same with the rifle instead of the pistol.' }),
  build({ name: 'tank-lap-no-damage', move: 'lap', want: ['pistol', ...TANK], idea: 'The same as tank-lap, but never any damage items.' }),
  build({ name: 'greed-tank-lap', move: 'lap', want: ['piggy', 'pistol', ...TANK], later: DAMAGE, idea: 'The same as tank-lap, but piggy banks come first.' }),
  build({ name: 'smg-vest-leech-lap', move: 'lap', want: ['smg', 'vest', 'leech'], idea: 'Run laps, buy only SMG upgrades, vests and leeches.' }),
  build({ name: 'offense-lap', move: 'lap', want: ['pistol', 'scope', 'gunpowder', 'coffee', 'dice', 'apbullets', 'sniper', 'glass'], idea: 'Run laps, buy only the pistol and damage.' }),
  build({ name: 'rage-lap', move: 'lap', want: ['rage', 'pistol', 'watch', 'brain', 'plaster', 'plate'], idea: 'Run laps, buy rage, cooldown items and a little defense.' }),
  build({ name: 'medkits-lap', move: 'lap', want: [], heal: 0.95, idea: 'Run laps with the starting pistol, buy nothing but medkits.' }),
  build({ name: 'tank-away', move: 'away', want: ['pistol', ...TANK], later: DAMAGE, idea: 'The shopping list of tank-lap, but just back away from the enemies.' }),
  build({ name: 'tank-spin', move: 'stand', spin: true, want: ['pistol', ...TANK], later: DAMAGE, idea: 'The shopping list of tank-lap, but stand still, spin and shoot.' }),
];
export default strategies;
