/** The one place that knows what a thing looks like in the interface. */
import { ABILITIES, CHARACTERS, ITEMS, weapon, type AbilityId, type CharacterId, type ItemId, type WeaponId } from './sim/content';

/** What each kind of thing is identified by. Enemies have no id, only their place in ZOMBIES. */
interface Ids { character: CharacterId; weapon: WeaponId; ability: AbilityId; item: ItemId; enemy: number }
export type IconKind = keyof Ids;

/** Same order as ZOMBIES in src/sim/content.ts */
const ENEMIES = ['🧟', '🏃', '🤮', '🎈', '🦍', '📦'];

const PICTURES: { [K in IconKind]: (id: Ids[K]) => string } = {
  character: (id) => CHARACTERS[id].icon,
  // Weapons have no picture of their own yet
  weapon: (id) => (weapon(id).kind === 'melee' ? '🗡️' : '🔫'),
  ability: (id) => ABILITIES[id].icon,
  item: (id) => ITEMS[id].icon,
  enemy: (id) => ENEMIES[id] ?? '❔',
};

/**
 * The icon of a thing as HTML, because all menus are built from strings. It is as high as the font around it, so the
 * place it is used in decides about the size. Once there are real pictures, only this file and .icon have to change.
 */
export function icon<K extends IconKind>(kind: K, id: Ids[K]): string {
  return `<i class="icon" aria-hidden="true">${PICTURES[kind](id)}</i>`;
}
