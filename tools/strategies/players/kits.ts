import { weapon, type AbilityId, type CharacterId, type ItemId, type WeaponId } from '../../../src/sim/content';
import { WORLD_H as H, WORLD_W as W } from '../../../src/sim/map';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, type Player, type Sim } from '../../../src/sim/sim';
import type { Strategy } from '../types';

/** Attempts to abuse one ability or passive effect with as little thinking as possible */

interface View { p: Player; near: number; x: number; y: number }
type Move = (v: View) => [number, number];

/** Distance and direction of the nearest enemy */
function look(sim: Sim): View {
  const v: View = { p: sim.players[0]!, near: 1e9, x: 0, y: 0 };
  for (let i = 0; i < sim.zn; i++) {
    if (sim.zrise[i]! > 0) continue;
    const x = sim.zx[i]! - v.p.x, y = sim.zy[i]! - v.p.y, d = Math.hypot(x, y) || 1;
    if (d < v.near) Object.assign(v, { near: d, x: x / d, y: y / d });
  }
  return v;
}

const stand: Move = () => [0, 0];
/** Clockwise along the outer wall, where no obstacle ever stands. Stops while nobody is near. */
const lap: Move = ({ p, near }) => {
  const m = 70, edge = m + 35;
  if (near > 560) return [0, 0];
  if (p.y < edge && p.x < W - edge) return [1, (m - p.y) / 60];
  if (p.x > W - edge && p.y < H - edge) return [(W - m - p.x) / 60, 1];
  if (p.y > H - edge && p.x > edge) return [-1, (H - m - p.y) / 60];
  return [p.x < edge ? (m - p.x) / 60 : 0, -1];
};
/** Away from the nearest enemy, a little towards the middle */
const away: Move = ({ p, near, x, y }) => (near > 400 ? [0, 0] : [-x + (W / 2 - p.x) / W, -y + (H / 2 - p.y) / H]);

type Want = WeaponId | AbilityId | ItemId;
/** Heal below 70 %, then whatever is on the list, most wanted first, reroll with money to spare. The first weapon on the list replaces the one in the first place. */
const shopFor = (wants: readonly Want[]) => (sim: Sim) => {
  const p = sim.players[0]!, rank = (id: string) => { const r = wants.indexOf(id as Want); return r < 0 ? 1e9 : r; };
  for (let guard = 0; guard < 100; guard++) {
    if (p.hp < p.stats.maxHp * 0.7 && sim.buy(0, 0)) continue;
    const ranks = p.offers.map((o) => {
      if (o.sold || o.kind === 'medkit' || o.price > p.money) return 1e9;
      const other = o.kind === 'weapon' && o.id !== p.weapons[0].id;
      return other && rank(o.id) >= rank(p.weapons[0].id) ? 1e9 : rank(o.id);
    });
    const best = Math.min(...ranks);
    if (best < 1e9 && sim.buy(0, ranks.indexOf(best), 0)) continue;
    if (p.money < sim.rerollPrice(p) * 3 || !sim.reroll(0)) return;
  }
};

/** When to press the utility and the special */
type Press = (v: View) => boolean;
const always: Press = () => true, never: Press = () => false;
const within = (d: number): Press => ({ near }) => near < d;

const kit = (name: string, char: CharacterId, idea: string, move: Move, utility: Press, special: Press, wants: readonly Want[]): Strategy => ({
  name: `kit-${name}`, char, idea, autoAim: true,
  create: () => ({
    shop: shopFor(wants),
    decide(sim) {
      const v = look(sim), [mx, my] = move(v), length = Math.max(1, Math.hypot(mx, my));
      // Pressing the utility again would end being invisible
      const press = (v.p.vanish <= 0 && utility(v) ? BTN_ABILITY1 : 0) | (special(v) ? BTN_ABILITY2 : 0);
      const melee = weapon(v.p.weapons[0].id).kind === 'melee';
      return { mx: mx / length, my: my / length, aim: melee && v.near < 150 ? Math.atan2(v.y, v.x) : undefined, buttons: BTN_PRIMARY | press };
    },
  }),
});

const TOUGH: Want[] = ['phoenix', 'exo', 'vest', 'plate', 'heart', 'leech', 'plaster', 'steak'], SOON: Want[] = ['brain', 'battery', 'watch'];

const strategies: Strategy[] = [
  kit('vanish-wall-run', 'ninja', 'Vanish whenever possible, set up a turret before that, otherwise run along the wall and hold fire. Buys everything that shortens the waits.',
    lap, always, within(500), ['turret', 'vanish', ...SOON, 'pistol', ...TOUGH]),
  kit('thorns-stand', 'tank', 'Stand still, hold fire and let them bite. Buys cactuses, armour and lifesteal.',
    stand, never, within(120), ['cactus', 'leech', ...TOUGH, 'sledge', 'shockwave']),
  kit('thorns-ram-lap', 'tank', 'Run laps along the wall, ram whenever possible. Buys cactuses, armour and shorter waits.',
    lap, within(150), within(120), ['ram', 'cactus', 'leech', ...SOON, ...TOUGH]),
  kit('turret-camp', 'engineer', 'Stand in one place, set up a turret whenever possible and put down a spring plate when somebody gets close.',
    stand, within(70), within(500), ['turret', ...SOON, 'springplate', 'pistol', 'sniper', 'gunpowder', ...TOUGH]),
  kit('dodge-leech-lap', 'acrobat', 'Run laps along the wall and hold fire. Buys feathers until half of all hits miss, then lifesteal and armour.',
    lap, within(77), within(260), ['feather', 'leech', 'pistol', ...TOUGH, 'gunpowder', 'scope']),
  kit('plate-away', 'engineer', 'Walk away from the nearest enemy, put down a spring plate when it is close, hold fire.',
    away, within(110), within(500), ['springplate', ...SOON, 'turret', 'pistol', 'smg', ...TOUGH, 'gunpowder']),
];
export default strategies;
