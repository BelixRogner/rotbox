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
/** What abilities do while they last */
export const KIT_LASTING = Object.values(KITS).flatMap((k) => (k.lasting ? [k.lasting] : []));
/** Abilities that are not part of sim.ts */
export const KIT_ABILITIES: Kit['abilities'] = Object.assign({}, ...Object.values(KITS).map((k) => k.abilities)) as Partial<Record<AbilityId, never>>;
