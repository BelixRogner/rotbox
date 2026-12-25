import { ITEMS, weapon, type Stats } from '../../../src/sim/content';
import { WORLD_H, WORLD_W } from '../../../src/sim/map';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, BTN_SECONDARY, type Offer, type Player, type Sim } from '../../../src/sim/sim';
import type { Decision, Strategy } from '../types';

/** Blind patterns: they know their own position, the walls and their own state, never zombies or shots. */

const CX = WORLD_W / 2, CY = WORLD_H / 2;
const ABILITIES = BTN_ABILITY1 | BTN_ABILITY2;

// ── Shopping: a list of wishes, the first one that is on offer and affordable gets bought ──
type Wish = (o: Offer, p: Player) => boolean;
const heal: Wish = (o, p) => o.kind === 'medkit' && p.hp < p.stats.maxHp * 0.7;
const upgradeWeapon: Wish = (o, p) => o.kind === 'weapon' && p.weapons.some((w) => w.id === o.id);
const upgradeAbility: Wish = (o, p) => o.kind === 'ability' && p.abilities.some((a) => a.id === o.id);
const biggerGun: Wish = (o, p) => o.kind === 'weapon' && weapon(o.id).kind === 'ranged' && weapon(o.id).price > weapon(p.weapons[0].id).price;
const rifle: Wish = (o) => o.kind === 'weapon' && o.id === 'rifle';
const anyItem: Wish = (o) => o.kind === 'item';
const stat = (s: keyof Stats): Wish => (o) => o.kind === 'item' && ((ITEMS[o.id].mods as Partial<Stats>)[s] ?? 0) > 0;

const UPGRADES = [heal, upgradeWeapon, biggerGun, upgradeAbility, anyItem];
const RIFLE = [heal, rifle, stat('maxHp')];

function shopFor(wishes: readonly Wish[], sim: Sim): void {
  const p = sim.players[0]!;
  for (let guard = 0; guard < 100; guard++) {
    const wish = wishes.find((w) => p.offers.some((o) => !o.sold && o.price <= p.money && w(o, p)));
    if (wish) { sim.buy(0, p.offers.findIndex((o) => !o.sold && o.price <= p.money && wish(o, p)), 0); continue; }
    if (p.money < sim.rerollPrice(p) * 4 || !sim.reroll(0)) return;
  }
}

// ── Movement: every pattern returns the direction to walk in ──
type Walk = (p: Player, memo: { way: number }) => number;
/** Back and forth along the top wall */
const topWall = (margin: number, turnAt: number): Walk => (p, memo) => {
  if (p.x > WORLD_W - turnAt) memo.way = -1;
  if (p.x < turnAt) memo.way = 1;
  return Math.atan2(margin - p.y, memo.way * 200);
};
/** Back and forth along the left wall */
const leftWall = (margin: number, turnAt: number): Walk => (p, memo) => {
  if (p.y > WORLD_H - turnAt) memo.way = -1;
  if (p.y < turnAt) memo.way = 1;
  return Math.atan2(memo.way * 200, margin - p.x);
};
const circle = (r: number): Walk => (p) => {
  const a = Math.atan2(p.y - CY, p.x - CX) + 90 / r;
  return Math.atan2(CY + Math.sin(a) * r - p.y, CX + Math.cos(a) * r - p.x);
};
/** Clockwise around the whole arena */
const laps = (margin: number): Walk => (p) => {
  const e = margin + 60;
  if (p.y < e && p.x < WORLD_W - e) return Math.atan2(margin - p.y, 90);
  if (p.x > WORLD_W - e && p.y < WORLD_H - e) return Math.atan2(90, WORLD_W - margin - p.x);
  if (p.y > WORLD_H - e && p.x > e) return Math.atan2(WORLD_H - margin - p.y, -90);
  return Math.atan2(-90, margin - p.x);
};

const inward = (p: Player): Partial<Decision> => ({ aim: Math.atan2(CY - p.y, CX - p.x) });
const spinning = (): Partial<Decision> => ({ spin: 5 });

const make = (name: string, idea: string, walk: Walk, wishes: readonly Wish[], look?: (p: Player) => Partial<Decision>, fire = BTN_PRIMARY): Strategy => ({
  name: `blind-${name}`, idea,
  create() {
    const memo = { way: 1 };
    return {
      decide(sim) {
        const p = sim.players[0]!, a = walk(p, memo);
        return { mx: Math.cos(a), my: Math.sin(a), buttons: fire | ABILITIES, ...look?.(p) };
      },
      shop: (sim) => shopFor(wishes, sim),
    };
  },
});

const strategies: Strategy[] = [
  make('wall-rifle', 'Run back and forth along the top wall and shoot ahead; heal, buy rifles, then health.', topWall(30, 80), RIFLE),
  make('wall-upgrade', 'Run back and forth along the top wall and shoot ahead; heal, upgrade the gun, then buy anything.', topWall(75, 140), UPGRADES),
  make('side-wall', 'The same along the shorter left wall.', leftWall(30, 80), RIFLE),
  make('circle-inward', 'Run in a circle in the middle and always shoot at its center.', circle(170), UPGRADES, inward),
  make('circle-spin', 'Run in a circle in the middle while turning and shooting.', circle(170), UPGRADES, spinning),
  make('circle-spin-bat', 'Run in a circle in the middle while turning and swinging the bat.', circle(170), UPGRADES, spinning, BTN_SECONDARY),
  make('laps', 'Run laps around the arena and shoot ahead.', laps(75), UPGRADES),
];
export default strategies;
