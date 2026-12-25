/** What a weapon or an ability is called at a level, what it looks like and what is new about it. Every menu asks here. No DOM in here. */
import { t } from './i18n';
import type { LevelText } from './i18n/levels/types';
import { icon } from './icons';
import { WEAPONS, type AbilityId, type WeaponId } from './sim/content';

type Id = WeaponId | AbilityId;
const isWeapon = (id: Id): id is WeaponId => Object.hasOwn(WEAPONS, id);
const textOf = (id: Id, tier: number) => t.levels[id]?.[tier - 1] as Partial<LevelText> | undefined;

/** The name of its form, or that of the last level before it that has one */
export function formName(id: Id, tier: number): string {
  for (let n = tier; n > 1; n--) { const name = textOf(id, n)?.name; if (name) return name; }
  return isWeapon(id) ? t.weapons[id].name : t.abilities[id].name;
}
/** The name everybody knows it by, if its form is called differently */
export function rootName(id: Id, tier: number): string {
  const root = formName(id, 1);
  return formName(id, tier) === root ? '' : root;
}
export const formIcon = (id: Id, tier: number): string => (isWeapon(id) ? icon('weapon', id, tier) : icon('ability', id, tier));
/** What this level brings that the one before did not have. '' if only its numbers are better. */
export const whatIsNew = (id: Id, tier: number, arena: boolean): string => { const now = textOf(id, tier); return (arena && now?.arena) || now?.what || ''; };
/** For the sound lab: what a sound of this level belongs to */
export const soundName = (id: Id, tier: number, key: string): string => {
  for (let n = tier; n > 1; n--) { const name = textOf(id, n)?.sounds?.[key]; if (name) return name; }
  return '';
};
