/** Weapons and abilities as lists of labelled values. Shop, showcase and catalogue pick from the same lists. */
import { t } from './i18n';
import { feedText, num } from './markup';
import { abilityEffect, meleeRange, shotRange, weaponDps, type Effect } from './measure';
import { BASE_STATS, BURN, MAX_ABILITY_TIER, ZONES, abilityCooldown, throwDistance, weapon, weaponAt, weaponTierFactor, type AbilityId, type WeaponDef, type WeaponId, type ZoneDef } from './sim/content';
import { shieldStrength } from './sim/kits/shield';
import { percent, weaponPower } from './statinfo';

/** A value for every tier */
export interface Value { label: string; at: (tier: number) => string }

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

function shieldValues(id: WeaponId, d: WeaponDef): Value[] {
  const v = t.catalogue.values;
  return list([
    { label: v.block, at: (n) => num(shieldStrength(id, n), 0) },
    d.spikes && { label: v.biters, at: (n) => num(weaponPower(id, n, BASE_STATS).hit, 0) },
    { label: t.stats.knock, at: (n) => num(weaponAt(id, n).knock, 0) },
    { label: v.guard, at: () => degrees(d.arc!) },
    { label: v.raised, at: () => change(d.move - 1) },
  ]);
}

/** Without items and critical hits */
export function weaponValues(id: WeaponId): Value[] {
  const d = weapon(id), v = t.catalogue.values, burn = BURN[id], ground = d.burst && (ZONES[d.burst] as ZoneDef), special = traits(d);
  if (d.kind === 'shield') return shieldValues(id, d);
  const power = (n: number) => weaponPower(id, n, BASE_STATS);
  return list([
    { label: t.stats.damage, at: (n) => `${amount(d.damage)(power(n).hit)}${times(power(n).pellets)}` },
    { label: v.dps, at: (n) => num(weaponDps(id, n), 0) },
    d.feed && { label: v.dpsReloading, at: (n) => num(weaponDps(id, n, true), 0) },
    burn && { label: v.burning, at: (n) => num(burn.dps * weaponTierFactor(n), 0) },
    ground && { label: v.ground, at: (n) => num(ground.damage * weaponTierFactor(n), 0) },
    { label: v.rate, at: (n) => num(power(n).rate) },
    d.draw && { label: v.draw, at: () => seconds(d.draw!) },
    { label: t.stats.knock, at: (n) => num(weaponAt(id, n).knock, 0) },
    d.feed && { label: v.supply, at: () => feedText(d) },
    { label: v.range, at: (n) => num(d.kind === 'ranged' ? Math.round(shotRange(id, n) / 10) * 10 : meleeRange(id), 0) },
    d.spread && { label: v.spread, at: () => `±${degrees(d.spread!)}` },
    d.arc && { label: v.arc, at: () => degrees(d.arc!) },
    d.pierce && { label: t.stats.pierce, at: () => (d.pierce! >= 99 ? t.catalogue.all : num(d.pierce!)) },
    d.blast && { label: v.blast, at: () => num(d.blast!) },
    burn && { label: v.burns, at: () => seconds(burn.seconds) },
    ground && { label: v.groundTime, at: () => seconds(ground.life) },
    ground && ground.slow > 0 && { label: v.slow, at: () => share(ground.slow) },
    d.move !== 1 && { label: v.move, at: () => change(d.move - 1) },
    special && { label: v.special, at: () => special },
  ]);
}

export const cooldownText = (id: AbilityId, tier: number, recharge = 0) => seconds(abilityCooldown(id, tier, recharge));

/** Measured, without items and without the cooldown. The most important ones first. */
export function abilityValues(id: AbilityId): Value[] {
  const v = t.catalogue.values, first = abilityEffect(id, 1);
  const shown = (key: keyof Effect, label: string, format: (x: number) => string): Value | false => first[key] > 0 && { label, at: (n) => format(abilityEffect(id, n)[key]) };
  const whole = (x: number) => num(x, 0), more = (x: number) => change(x);
  return list([
    shown('revive', v.revive, seconds),
    shown('revived', v.revived, share),
    shown('mends', v.mends, whole),
    shown('stock', v.stock, whole),
    first.damage > 0 && { label: t.stats.damage, at: (n) => `${amount(first.damage)(abilityEffect(id, n).damage)}${times(first.health ? 1 : first.count)}` },
    shown('weapons', v.weapons, share),
    shown('dps', v.dps, whole),
    first.health > 0 && abilityEffect(id, MAX_ABILITY_TIER).count > 1 && { label: v.count, at: (n) => whole(abilityEffect(id, n).count) },
    shown('health', v.health, whole),
    shown('seconds', v.duration, seconds),
    shown('window', v.window, seconds),
    shown('heal', v.heal, share),
    shown('stun', v.stun, seconds),
    shown('radius', v.radius, whole),
    shown('distance', v.distance, whole),
    shown('range', v.range, whole),
    shown('slow', v.slow, share),
    shown('speed', t.stats.speed, more),
    shown('attackSpeed', t.stats.attackSpeed, more),
    shown('armor', t.stats.armor, (x) => `+${whole(x)}`),
    shown('invulnerable', v.invulnerable, seconds),
    id === 'grenade' && { label: v.throwing, at: () => `${whole(throwDistance(0))}–${whole(throwDistance(1))}` },
  ]);
}

/** What a better tier improves besides the cooldown, just the most important */
export const growing = (id: AbilityId, most = 2): Value[] => abilityValues(id).filter((v) => v.at(1) !== v.at(MAX_ABILITY_TIER)).slice(0, most);
