import type { AbilityId, CharacterId } from '../content';
import { knight } from './knight';
import { ninja } from './ninja';
import { gunner } from './gunner';
import { builder } from './builder';
import { necromancer } from './necromancer';
import { hunter } from './hunter';
import { pyro } from './pyro';
import { vampire } from './vampire';
import type { Kit } from './types';

/** Characters without an entry only differ in numbers */
export const KITS: Partial<Record<CharacterId, Kit>> = { knight, ninja, gunner, builder, necromancer, hunter, pyro, vampire };
export const KIT_STEPS: NonNullable<Kit['steps']> = Object.assign({}, ...Object.values(KITS).map((k) => k.steps)) as NonNullable<Kit['steps']>;
/** Abilities that are not part of sim.ts */
export const KIT_ABILITIES: Kit['abilities'] = Object.assign({}, ...Object.values(KITS).map((k) => k.abilities)) as Partial<Record<AbilityId, never>>;
