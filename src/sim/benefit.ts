/** Which offers of the shop are of any use to a player. The server refuses the others, the shop greys them out. */
import {
  CHARACTERS, DODGE_MAX, ITEMS, MAX_ABILITY_TIER, MAX_WEAPON_TIER, WEAPONS, fits, weapon, type AbilityId, type Stats, type WeaponDef, type WeaponId,
} from './content';
import type { Offer, Player } from './sim';

/** The player has such a weapon, or can get one */
const canCarry = (p: Player, is: (d: WeaponDef) => boolean) =>
  p.weapons.some((w) => is(weapon(w.id))) || (Object.keys(WEAPONS) as WeaponId[]).some((id) => is(weapon(id)) && (fits(p.char, 0, id) || fits(p.char, 1, id)));
const knows = (p: Player, ...ids: AbilityId[]) => p.abilities.some((a) => ids.includes(a.id));
const usesAmmo = (p: Player) => p.stats.endless <= 0 && canCarry(p, (d) => !!d.feed);

/** When more of a stat helps. Those that are missing here always do. */
const HELPS: Partial<Record<keyof Stats, (p: Player) => boolean>> = {
  ranged: (p) => knows(p, 'turret') || canCarry(p, (d) => d.kind === 'ranged'),
  melee: (p) => knows(p, 'knives', 'ram') || canCarry(p, (d) => d.kind === 'melee'),
  pierce: (p) => canCarry(p, (d) => d.kind === 'ranged' && !d.flame && !d.blast && d.pierce! < 90),
  endless: usesAmmo,
  refund: (p) => usesAmmo(p) && p.stats.refund < 100,
  crit: (p) => p.stats.crit < 100,
  dodge: (p) => p.stats.dodge < DODGE_MAX,
};

/** One effect that helps is enough. What an item takes away does not matter here. */
export function helps(p: Player, o: Offer): boolean {
  switch (o.kind) {
    case 'medkit': return p.hp < p.stats.maxHp;
    case 'item': return (Object.entries(ITEMS[o.id].mods) as [keyof Stats, number][]).some(([k, n]) => n > 0 && (HELPS[k]?.(p) ?? true));
    // Utility and special belong to the character: only what a player has gets better
    case 'ability': return (p.abilities.find((a) => a.id === o.id)?.tier ?? MAX_ABILITY_TIER) < MAX_ABILITY_TIER;
    case 'weapon': {
      const own = p.weapons.find((w) => w.id === o.id);
      return own ? own.tier < MAX_WEAPON_TIER : CHARACTERS[p.char].slots.some((_, slot) => fits(p.char, slot as 0 | 1, o.id));
    }
  }
}
