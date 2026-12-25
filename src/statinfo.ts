/** Explains stats and weapons in numbers a player can use. Takes everything from the formulas of the game. No DOM in here. */
import type { Messages } from './i18n/en';
import {
  AMBUSH_SECONDS, DODGE_MAX, ITEMS, REFUND, SECOND_WIND, THORNS, ZOMBIES, Z_WALKER, MIN_COOLDOWN, STAT_FLAG, STAT_PERCENT, abilityCooldown, armorFactor, attackRate, damageBoost, rarityWeights, weaponAt,
  weaponTierFactor, zombieDamageScale, zombieHpScale, type ItemId, type Stats, type WeaponId,
} from './sim/content';
import { GAINS, type Gain } from './sim/levels';
import type { Player } from './sim/sim';

export const number = (t: Messages, v: number, digits = 1) => v.toLocaleString(t.locale, { maximumFractionDigits: digits });
export const percent = (t: Messages, v: number, digits = 0) => `${number(t, v, digits)}${t.locale.startsWith('de') ? ' %' : '%'}`;
/** What a level of an ability brings, see src/sim/levels.ts */
export function gainValue(t: Messages, k: Gain, v: number): string {
  switch (GAINS[k]) {
    case 'percent': case 'share': return percent(t, v);
    case 'seconds': return t.shop.seconds(number(t, v, 2));
    case 'count': return number(t, v);
  }
}
/** The value of a stat as it is, without a sign for a plus */
export const statValue = (t: Messages, k: keyof Stats, v: number) => (STAT_FLAG.has(k) ? '' : STAT_PERCENT.has(k) ? percent(t, v, 1) : number(t, v));

type Buyer = Pick<Player, 'stats' | 'abilities'>;
type Explain = (t: Messages, p: Buyer, wave: number) => string;

/** For everything that is a factor: how much it differs from 1, and whether it is more */
const versus = (t: Messages, factor: number): [string, boolean] => [percent(t, Math.abs(factor - 1) * 100), factor >= 1];
const chance = (t: Messages, v: number, most = 100) => percent(t, Math.min(most, Math.max(0, v)));
/** Never below nothing, where a negative value has no effect */
const plus = (v: number) => Math.max(0, v);

const EXPLAIN: Record<keyof Stats, Explain> = {
  maxHp: (t, { stats }, wave) => {
    const bite = Math.max(1, ZOMBIES[Z_WALKER]!.damage * zombieDamageScale(wave + 1) * armorFactor(stats.armor));
    return t.effects.maxHp(number(t, Math.ceil(stats.maxHp / bite)));
  },
  regen: (t, { stats }) => t.effects.regen(number(t, Math.abs(stats.regen) * 60, 0), stats.regen >= 0),
  armor: (t, { stats }) => { const [n, more] = versus(t, armorFactor(stats.armor)); return t.effects.armor(n, !more || stats.armor === 0); },
  speed: (t, { stats }) => t.effects.speed(...versus(t, 1 + stats.speed / 100)),
  damage: (t, { stats }) => t.effects.damage(...versus(t, damageBoost(stats.damage))),
  ranged: (t, { stats }) => t.effects.ranged(...versus(t, damageBoost(stats.ranged))),
  melee: (t, { stats }) => t.effects.melee(...versus(t, damageBoost(stats.melee))),
  attackSpeed: (t, { stats }) => t.effects.attackSpeed(...versus(t, attackRate(stats.attackSpeed))),
  crit: (t, { stats }) => t.effects.crit(chance(t, stats.crit)),
  cooldown: (t, { stats, abilities }) => {
    const [utility, special] = abilities.map((a) => `${t.abilities[a.id].name} ${t.shop.seconds(number(t, abilityCooldown(a.id, a.tier, stats.cooldown)))}`);
    return t.effects.cooldown(utility!, special!);
  },
  lifesteal: (t, { stats }) => t.effects.lifesteal(number(t, plus(stats.lifesteal))),
  pickup: (t, { stats }) => t.effects.pickup(...versus(t, 1 + stats.pickup / 100)),
  greed: (t, { stats }) => t.effects.greed(...versus(t, 1 + stats.greed / 100)),
  luck: (t, { stats }, wave) => {
    const weights = rarityWeights(wave, stats.luck), all = weights.reduce((a, b) => a + b, 0);
    const [, rare, epic, legendary] = weights.map((w) => percent(t, (w / all) * 100));
    return t.effects.luck(rare!, epic!, legendary!);
  },
  knock: (t, { stats }) => t.effects.knock(...versus(t, 1 + stats.knock / 100)),
  pierce: (t, { stats }) => t.effects.pierce(number(t, plus(stats.pierce))),
  endless: (t) => t.effects.endless(),
  dodge: (t, { stats }) => t.effects.dodge(chance(t, stats.dodge, DODGE_MAX)),
  thorns: (t, { stats }, wave) => t.effects.thorns(number(t, (THORNS.damage * zombieHpScale(wave + 1) * plus(stats.thorns)) / 100, 0)),
  ambush: (t, { stats }) => t.effects.ambush(percent(t, plus(stats.ambush)), number(t, AMBUSH_SECONDS)),
  recharge: (t, { stats }) => t.effects.recharge(percent(t, plus(stats.recharge), 1)),
  refund: (t, { stats }) => t.effects.refund(chance(t, stats.refund), percent(t, REFUND * 100)),
  secondWind: (t, { stats }) => t.effects.secondWind(number(t, plus(stats.secondWind)), number(t, stats.maxHp * SECOND_WIND.health, 0)),
};
/** wave: the one that was just finished */
export const explain = (t: Messages, k: keyof Stats, p: Buyer, wave: number): string => EXPLAIN[k](t, p, wave);

/** The stats after buying an item, with the same limits as Sim.giveItem */
export function statsWith(stats: Stats, id: ItemId): Stats {
  const next = { ...stats };
  for (const [k, v] of Object.entries(ITEMS[id].mods) as [keyof Stats, number][]) next[k] += v;
  next.maxHp = Math.max(10, next.maxHp);
  return next;
}

/** One attack, attacks per second and damage per second on a single target, critical hits included, without reloading */
export function weaponPower(id: WeaponId, tier: number, stats: Stats): { hit: number; pellets: number; rate: number; dps: number } {
  const d = weaponAt(id, tier), pellets = d.pellets ?? 1;
  const hit = d.damage * weaponTierFactor(tier) * damageBoost(stats.damage) * damageBoost(d.kind === 'ranged' ? stats.ranged : stats.melee);
  const rate = 1 / Math.max(MIN_COOLDOWN, (d.cooldown + (d.draw ?? 0)) / attackRate(stats.attackSpeed));
  return { hit, pellets, rate, dps: hit * pellets * rate * (1 + Math.min(1, plus(stats.crit) / 100)) };
}
