/** What the showcase of the lab has to know about the content besides the tables themselves. No DOM in here. */
import { helps } from '../sim/benefit';
import {
  CHARACTERS, ITEMS, WEAPONS, capacity, characterStats, fits, type AbilityId, type CharacterId, type ItemId, type WeaponId,
} from '../sim/content';
import { KITS } from '../sim/kits';
import type { Offer, Player } from '../sim/sim';

/**
 * What the published game already had. Everything that is not listed here is marked as new, so whatever gets added
 * to content.ts later is marked by itself. After a release the new ids move in here.
 */
export const RELEASED: Readonly<Record<'character' | 'weapon' | 'ability' | 'item', readonly string[]>> = {
  character: ['survivor', 'acrobat', 'tank', 'gunner', 'engineer', 'ninja'],
  weapon: ['pistol', 'smg', 'shotgun', 'rifle', 'flamer', 'launcher', 'minigun', 'bat', 'machete', 'sledge', 'chainsaw', 'katana'],
  ability: ['dash', 'roll', 'ram', 'blink', 'vanish', 'grenade', 'knives', 'shockwave', 'mine', 'rage', 'turret'],
  item: [
    'steak', 'boots', 'scope', 'gloves', 'coffee', 'magnet', 'plate', 'plaster', 'clover', 'dice', 'watch', 'leech', 'piggy', 'gunpowder', 'spring',
    'vest', 'apbullets', 'energy', 'heart', 'berserk', 'sniper', 'glass', 'exo', 'brain', 'cactus', 'feather', 'pouch', 'mask', 'battery', 'phoenix', 'supply',
  ],
};
export type Kind = keyof typeof RELEASED;

export const isNew = (kind: Kind, id: string): boolean => !RELEASED[kind].includes(id);
/** An old character that now plays differently */
export const isReworked = (id: CharacterId): boolean => !isNew('character', id) && id in KITS;

export const characterIds = () => Object.keys(CHARACTERS) as CharacterId[];

/** A fresh player of this character, as far as benefit.ts looks at one */
function starter(char: CharacterId): Player {
  const { weapons, abilities } = CHARACTERS[char], stats = characterStats(char);
  return {
    char, stats, hp: stats.maxHp, items: {},
    weapons: weapons.map((id) => ({ id, tier: 1 })), ammo: weapons.map(capacity), abilities: abilities.map((id: AbilityId) => ({ id, tier: 1 })),
  } as unknown as Player;
}
export const itemOffer = (id: ItemId): Offer => ({ kind: 'item', id, price: ITEMS[id].price, sold: false }) as Offer;
/** The characters who get something out of an item with what they start with */
export const usefulFor = (id: ItemId): CharacterId[] => characterIds().filter((c) => helps(starter(c), itemOffer(id)));

/** The hands (1, 2) in which a character can carry a weapon */
export const hands = (char: CharacterId, id: WeaponId): (1 | 2)[] => ([0, 1] as const).filter((s) => fits(char, s, id)).map((s) => (s + 1) as 1 | 2);
export const carriers = (id: WeaponId): CharacterId[] => characterIds().filter((c) => hands(c, id).length);
/** Where a weapon goes with one click: where it fits, otherwise shields into the second hand and the rest into the first */
export function slotFor(char: CharacterId, id: WeaponId): 0 | 1 {
  const [hand] = hands(char, id);
  if (hand) return (hand - 1) as 0 | 1;
  return ['shield', 'tool'].includes(WEAPONS[id].kind) ? 1 : 0;
}
