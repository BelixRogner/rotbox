/** What every level of an ability brings, for the shop and the lab. The numbers are those the simulation uses. */
import {
  AKIMBO, BASH, BLINK, CLONE, DASH, DEFIB, DOG, FIRE, LEAP, NOVA, RAGE, RAISE, RAM, ROLL, SHOCKWAVE, STORM, TAUNT, VANISH, ZONES,
  abilityPower, batSeconds, byTier, grenadeRadius, raiseMost, reviveHealth, reviveSeconds, rollTumble, stockOf, wraithSeconds, type AbilityId, type CharacterId,
} from './content';

/** percent: compared with level I. seconds and share (of a hundred) are absolute, count is a number of things. */
export const GAINS = {
  distance: 'percent', area: 'percent', damage: 'percent', toughness: 'percent',
  duration: 'seconds', safe: 'seconds', stun: 'seconds', trail: 'seconds',
  revive: 'seconds',
  loaded: 'share', heals: 'share', health: 'share',
  skeletons: 'count', pieces: 'count', colossus: 'count', healing: 'count',
} as const;
export type Gain = keyof typeof GAINS;
type Level = Partial<Record<Gain, number>>;

/** What an ability does at a level. Everything in percent only matters compared with the other levels. */
const LEVELS: Record<AbilityId, (tier: number, power: number, char?: CharacterId) => Level> = {
  dash: (n) => ({ distance: byTier(DASH.seconds, DASH.perTier, n) }),
  roll: (n, _, char) => ({
    distance: rollTumble(n), safe: byTier(ROLL.invuln, ROLL.invulnPerTier, n),
    ...(char === 'gunner' && { loaded: 100 * byTier(AKIMBO.roll, AKIMBO.rollPerTier, n) }),
  }),
  ram: (n, damage) => ({ distance: byTier(RAM.seconds, RAM.perTier, n), damage }),
  blink: (n) => ({ distance: byTier(BLINK.distance, BLINK.perTier, n) }),
  vanish: (n) => ({ duration: byTier(VANISH.seconds, VANISH.perTier, n) }),
  bash: (n, damage) => ({ distance: byTier(BASH.seconds, BASH.perTier, n), damage, stun: byTier(BASH.stun, BASH.stunPerTier, n) }),
  wall: (n, toughness) => ({ pieces: stockOf('wall', n), toughness }),
  wraith: (n) => ({ duration: wraithSeconds(n) }),
  leap: (n, damage) => ({ distance: byTier(LEAP.dash, LEAP.perTier, n), area: byTier(1, LEAP.spread, n), damage }),
  firedash: (n, damage) => ({ distance: byTier(FIRE.dash, FIRE.dashPerTier, n), trail: byTier(ZONES.trail.life, FIRE.trailPerTier, n), damage }),
  bats: (n) => ({ duration: batSeconds(n) }),
  grenade: (_, damage) => ({ damage, area: grenadeRadius(damage) }),
  knives: (_, damage) => ({ damage }),
  shockwave: (n, damage) => ({ damage, area: byTier(SHOCKWAVE.radius, SHOCKWAVE.perTier, n), stun: SHOCKWAVE.stun * damage }),
  mine: () => ({}),
  rage: (n) => ({ duration: byTier(RAGE.seconds, RAGE.perTier, n) }),
  storm: (n, damage) => ({ duration: byTier(STORM.seconds, STORM.perTier, n), damage }),
  turret: (_, power) => ({ damage: power, toughness: power }),
  taunt: (n) => ({ duration: byTier(ZONES.challenge.life, TAUNT.secondsPerTier, n), area: byTier(ZONES.challenge.radius, TAUNT.radiusPerTier, n) }),
  clone: (_, power) => ({ damage: power, toughness: power, stun: CLONE.stun * power }),
  trap: (_, power) => ({ damage: power, toughness: power }),
  raise: (n, power) => ({ skeletons: raiseMost(n), damage: power, toughness: power, colossus: n >= RAISE.colossusTier ? 1 : 0 }),
  sic: (_, damage) => ({ damage, duration: DOG.hold + DOG.holdPerPower * (damage - 1) }),
  inferno: (n, damage) => ({ damage, area: ZONES.nova.radius + ZONES.nova.grow * byTier(ZONES.nova.life, FIRE.novaPerTier, n) }),
  medpack: (_, power) => ({ healing: Math.round(ZONES.medpack.heals * power) }),
  defib: (n, damage) => ({ revive: reviveSeconds(n), health: 100 * reviveHealth(n), damage, area: byTier(DEFIB.radius, DEFIB.perTier, n), stun: DEFIB.stun * damage }),
  bloodnova: (n, damage) => ({ damage, area: byTier(NOVA.radius, NOVA.perTier, n), heals: 100 * NOVA.heal * Math.round(byTier(NOVA.victims, NOVA.victimsPerTier, n)) }),
};

/** The character only matters where their kit adds something, like the gunner loading during a roll */
export function abilityLevel(id: AbilityId, tier: number, char?: CharacterId): Level {
  const level = LEVELS[id](tier, abilityPower(tier), char), first = LEVELS[id](1, abilityPower(1), char);
  return Object.fromEntries(gainsOf(level).map((k) => [k, GAINS[k] === 'percent' ? (100 * level[k]!) / first[k]! : level[k]!]));
}
export const gainsOf = (level: Level): Gain[] => Object.keys(level) as Gain[];
