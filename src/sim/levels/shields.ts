/** Levels of the package `shields`, see docs/levels.md. pistol.ts, sword.ts and turret.ts show how it is done. */
import type { AbilityId, WeaponId } from '../content';
import type { AbilityLevels, WeaponLevels } from './types';

export const weapons: Partial<Record<WeaponId, WeaponLevels>> = {};
export const abilities: Partial<Record<AbilityId, AbilityLevels>> = {};
