import type { CharacterId } from '../../sim/content';
import { knight } from './knight';
import { ninja } from './ninja';
import { gunner } from './gunner';
import { builder } from './builder';
import { necromancer } from './necromancer';
import { hunter } from './hunter';
import { pyro } from './pyro';
import { vampire } from './vampire';
import { medic } from './medic';
import { engineer } from './engineer';
import type { Look } from './types';

/** Characters without an entry are drawn in atlas.ts */
export const LOOKS: Partial<Record<CharacterId, Look>> = { knight, ninja, gunner, builder, necromancer, hunter, pyro, vampire, medic, engineer };
/** Abilities and units belong to whoever has them, not only to the character they were made for. Sounds are joined the same way in src/sounds.ts. */
export const ABILITY_LOOKS: NonNullable<Look['abilities']> = Object.assign({}, ...Object.values(LOOKS).map((l) => l.abilities)) as NonNullable<Look['abilities']>;
export const SHOT_LOOKS: NonNullable<Look['shots']> = Object.assign({}, ...Object.values(LOOKS).map((l) => l.shots)) as NonNullable<Look['shots']>;
export const BULLET_LOOKS: NonNullable<Look['bullets']> = Object.assign({}, ...Object.values(LOOKS).map((l) => l.bullets)) as NonNullable<Look['bullets']>;
export const STRIKE_LOOKS: NonNullable<Look['strikes']> = Object.assign({}, ...Object.values(LOOKS).map((l) => l.strikes)) as NonNullable<Look['strikes']>;
export const EVENT_LOOKS = Object.values(LOOKS).flatMap((l) => l.events ?? []);
export const ZONE_LOOKS: NonNullable<Look['zones']> = Object.assign({}, ...Object.values(LOOKS).map((l) => l.zones)) as NonNullable<Look['zones']>;
export const EVERY_FRAME = Object.values(LOOKS).flatMap((l) => (l.every ? [l.every] : []));
export const UNIT_LOOKS: NonNullable<Look['units']> = Object.assign({}, ...Object.values(LOOKS).map((l) => l.units)) as NonNullable<Look['units']>;
export const BROKEN_LOOKS: NonNullable<Look['broken']> = Object.assign({}, ...Object.values(LOOKS).map((l) => l.broken)) as NonNullable<Look['broken']>;
