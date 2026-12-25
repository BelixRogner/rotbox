/** Weapons and abilities as lists of labelled values. Shop, showcase and catalogue pick from the same lists. */
import { t } from './i18n';
import { icon } from './icons';
import { coins, feedText, num } from './markup';
import { abilityEffect, meleeRange, shotRange, walkingSpeed, weaponDps, type Effect } from './measure';
import {
  BASE_STATS, BURN, MAX_ABILITY_TIER, TRAPS, ZOMBIES, ZONES, Z_BOSS, abilityCooldown, isBossWave, throwDistance, reviveCooldown, reviveHealth, reviveSeconds, shockOf, trapPower, weapon, weaponAt, weaponTierFactor,
  damageBoost, type AbilityId, type Stats, type WeaponDef, type WeaponId, type ZoneDef,
} from './sim/content';
import { shieldStrength } from './sim/kits/shield';
import { toolWait } from './sim/tools';
import { percent, weaponPower } from './statinfo';

/** A value for every tier. minor: only for lists with a lot of room */
/** team: means nothing without friends, or is different in the arena, so it is left out there */
export interface Value { label: string; at: (tier: number) => string; minor?: true; team?: true }

export const seconds = (v: number) => t.shop.seconds(num(v, v < 1 ? 2 : 1));
const degrees = (rad: number) => `${num((rad * 180) / Math.PI, 0)}°`;
const share = (v: number) => percent(t, v * 100);
const change = (v: number) => `<span class="${v < 0 ? 'neg' : 'pos'}">${v > 0 ? '+' : ''}${share(v)}</span>`;
/** Damage at every tier with a decimal place if it starts small, otherwise as a whole number */
const amount = (first: number) => (v: number) => num(v, first < 10 ? 1 : 0);
const times = (n: number) => (n > 1 ? ` × ${n}` : '');
const list = (all: readonly (Value | false | undefined | 0 | '')[]): Value[] => all.filter((v): v is Value => !!v);

const TRAITS = ['seek', 'ricochet', 'returns', 'lob', 'pull', 'trail'] as const;
const traits = (d: WeaponDef) => TRAITS.filter((k) => d[k]).map((k) => t.catalogue.traits[k]).join(', ');

function shieldValues(id: WeaponId, d: WeaponDef, stats: Stats): Value[] {
  const v = t.catalogue.values;
  return list([
    { label: v.block, at: (n) => num(shieldStrength(id, n), 0) },
    d.spikes && { label: v.biters, at: (n) => num(weaponPower(id, n, stats).hit, 0) },
    { label: t.stats.knock, at: (n) => num(weaponAt(id, n).knock, 0), minor: true },
    { label: v.guard, at: () => degrees(d.arc!) },
    { label: v.raised, at: () => change(d.move - 1) },
  ]);
}

/** Damage per second of a spike trap to everybody on it */
export const trapDamage = (tier: number, stats: Stats): number => ZONES.spikes.damage * trapPower(tier) * damageBoost(stats.damage);

/** What only this tool has. Its supply or its cooldown comes by itself. */
const TOOL_VALUES: Partial<Record<WeaponId, (stats: Stats) => Value[]>> = {
  trap: (stats) => {
    const v = t.catalogue.values, spikes = ZONES.spikes;
    return [
      { label: v.dps, at: (n) => num(trapDamage(n, stats), 0) },
      { label: v.slow, at: () => share(spikes.slow) },
      { label: v.atOnce, at: () => num(TRAPS), minor: true },
      { label: v.radius, at: () => num(spikes.radius), minor: true },
    ];
  },
  defib: (stats) => {
    const v = t.catalogue.values;
    return [
      { label: t.stats.damage, at: (n) => num(shockOf(n).damage * damageBoost(stats.damage), 0) },
      { label: v.targets, at: (n) => num(shockOf(n).targets) },
      { label: v.stun, at: (n) => seconds(shockOf(n).stun) },
      { label: v.range, at: (n) => num(shockOf(n).reach), minor: true },
      { label: v.revive, at: (n) => seconds(reviveSeconds(n)), team: true },
      { label: v.revived, at: (n) => share(reviveHealth(n)), team: true },
      { label: v.again, at: (n) => seconds(reviveCooldown(n, stats.cooldown)), team: true },
    ];
  },
};
function toolValues(id: WeaponId, d: WeaponDef, stats: Stats): Value[] {
  const v = t.catalogue.values, wait = (n: number) => seconds(toolWait(id, n, stats.cooldown));
  return list([
    !d.feed && { label: t.shop.cooldownName, at: wait },
    ...(TOOL_VALUES[id]?.(stats) ?? []),
    d.feed && { label: v.hoard, at: () => `${icon('ammo', d.feed!)}&nbsp;${t.feeds[d.feed!].amount(num(d.capacity!))}` },
    d.feed && { label: v.another, at: wait },
  ]);
}

/** Measured from the middle of the character */
export const rangeOf = (id: WeaponId, tier: number) => (weapon(id).kind === 'ranged' ? Math.round(shotRange(id, tier) / 10) * 10 : meleeRange(id));

/** stats: those of whoever holds it. Without them the values are without items and critical hits. */
export function weaponValues(id: WeaponId, stats?: Stats): Value[] {
  const d = weapon(id), v = t.catalogue.values, burn = BURN[id], ground = d.burst && (ZONES[d.burst] as ZoneDef), special = traits(d);
  if (d.kind === 'shield') return shieldValues(id, d, stats ?? BASE_STATS);
  if (d.kind === 'tool') return toolValues(id, d, stats ?? BASE_STATS);
  const power = (n: number) => weaponPower(id, n, stats ?? BASE_STATS);
  return list([
    { label: t.stats.damage, at: (n) => `${amount(d.damage)(power(n).hit)}${times(power(n).pellets)}` },
    { label: v.dps, at: (n) => num(stats ? power(n).dps : weaponDps(id, n), 0) },
    d.feed && { label: v.dpsReloading, at: (n) => num(weaponDps(id, n, true), 0), minor: true },
    burn && { label: v.burning, at: (n) => num(burn.dps * weaponTierFactor(n), 0) },
    ground && { label: v.ground, at: (n) => num(ground.damage * weaponTierFactor(n), 0) },
    { label: v.rate, at: (n) => num(power(n).rate) },
    d.draw && { label: v.draw, at: () => seconds(d.draw!) },
    { label: t.stats.knock, at: (n) => num(weaponAt(id, n).knock, 0), minor: true },
    d.feed && { label: v.supply, at: () => feedText(d) },
    { label: v.range, at: (n) => num(rangeOf(id, n), 0) },
    d.spread && { label: v.spread, at: () => `±${degrees(d.spread!)}`, minor: true },
    d.arc && { label: v.arc, at: () => degrees(d.arc!), minor: true },
    d.pierce && { label: t.stats.pierce, at: () => (d.pierce! >= 99 ? t.catalogue.all : num(d.pierce!)) },
    d.blast && { label: v.blast, at: () => num(d.blast!) },
    burn && { label: v.burns, at: () => seconds(burn.seconds), minor: true },
    ground && { label: v.groundTime, at: () => seconds(ground.life), minor: true },
    ground && ground.slow > 0 && { label: v.slow, at: () => share(ground.slow), minor: true },
    d.move !== 1 && { label: v.move, at: () => change(d.move - 1) },
    special && { label: v.special, at: () => special },
  ]);
}

/** What a weapon does. The arena has its own words for a tool that is different there, and leaves out what takes friends. */
export const weaponText = (id: WeaponId, arena = false): string => (arena && t.arena.tools[id]) || t.weapons[id].desc;

export const cooldownText = (id: AbilityId, tier: number, recharge = 0) => seconds(abilityCooldown(id, tier, recharge));

/** Measured, without items and without the cooldown. The most important ones first. */
export function abilityValues(id: AbilityId): Value[] {
  const v = t.catalogue.values, first = abilityEffect(id, 1);
  const shown = (key: keyof Effect, label: string, format: (x: number) => string): Value | false => first[key] > 0 && { label, at: (n) => format(abilityEffect(id, n)[key]) };
  const whole = (x: number) => num(x, 0), more = (x: number) => change(x);
  return list([
    shown('mends', v.mends, whole),
    shown('stock', v.stock, whole),
    shown('builds', v.builds, seconds),
    first.damage > 0 && { label: t.stats.damage, at: (n) => `${amount(first.damage)(abilityEffect(id, n).damage)}${times(first.health ? 1 : first.count)}` },
    shown('weapons', v.weapons, share),
    shown('dps', v.dps, whole),
    first.health > 0 && abilityEffect(id, MAX_ABILITY_TIER).count > 1 && { label: v.count, at: (n) => whole(abilityEffect(id, n).count) },
    shown('health', v.health, whole),
    shown('seconds', v.duration, seconds),
    shown('window', v.window, seconds),
    shown('heal', v.heal, share),
    // The upper levels of adrenaline
    abilityEffect(id, MAX_ABILITY_TIER).lifeline > 0 && { label: v.lifeline, at: (n) => { const left = abilityEffect(id, n).lifeline; return left ? share(left) : t.catalogue.never; }, team: true },
    shown('stun', v.stun, seconds),
    ...[shown('radius', v.radius, whole)].map((x): Value | false => x && (id === 'adrenaline' ? { ...x, team: true } : x)),
    shown('distance', v.distance, whole),
    shown('range', v.range, whole),
    shown('slow', v.slow, share),
    shown('speed', t.stats.speed, more),
    shown('attackSpeed', t.stats.attackSpeed, more),
    shown('reload', v.reload, more),
    shown('armor', t.stats.armor, (x) => `+${whole(x)}`),
    shown('invulnerable', v.invulnerable, seconds),
    id === 'grenade' && { label: v.throwing, at: () => `${whole(throwDistance(0))}–${whole(throwDistance(1))}` },
  ]);
}

/** What an ability does. The arena has its own words where it is different. */
export const abilityText = (id: AbilityId, arena = false): string => (arena && t.arena.abilities[id]) || t.abilities[id].desc;

/** How many values say the most important: of adrenaline both what it does and the saved life, of the wall also how long it takes */
const MOST: Partial<Record<AbilityId, number>> = { adrenaline: 5, wall: 3 };
/** What a better tier improves besides the cooldown, just the most important */
export const growing = (id: AbilityId, most = MOST[id] ?? 2): Value[] => abilityValues(id).filter((v) => v.at(1) !== v.at(MAX_ABILITY_TIER)).slice(0, most);

/** Of an enemy in the first wave, by its place in ZOMBIES */
export function enemyValues(i: number): Value[] {
  const v = t.catalogue.values, d = ZOMBIES[i]!;
  // The boss has its own waves instead of a first one
  const bossWaves = Array.from({ length: 30 }, (_, w) => w + 1).filter(isBossWave).slice(0, 3);
  return [
    { label: v.health, at: () => num(d.hp, 0) },
    { label: t.stats.damage, at: () => num(d.damage) },
    { label: t.stats.speed, at: () => t.catalogue.ofYours(share(d.speed / walkingSpeed())) },
    { label: v.coins, at: () => coins(d.coins) },
    { label: v.knocked, at: () => share(d.push) },
    { label: i === Z_BOSS ? v.waves : v.from, at: () => (i === Z_BOSS ? `${bossWaves.join(', ')} …` : num(d.from)) },
  ];
}
