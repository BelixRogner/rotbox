import type { AbilityId, UnitKind, WeaponId } from '../../sim/content';
import type { GameEvent, Player, Sim } from '../../sim/sim';
import type { Unit } from '../../sim/units';
import type { Sound } from '../../audio';
import type { CharacterArt, Ctx } from '../draw';
import type { PlayerView, Renderer } from '../renderer';

/** How a character and everything that came with it looks and sounds. Each has its own file next to this one. */
export interface Look {
  character?: CharacterArt;
  /** Grip at x=0, pointing right */
  weapons?: Partial<Record<WeaponId, (g: Ctx) => void>>;
  /** Further graphics as [width, height, draw], origin in the middle. Found at atlas.extra[name], so the names have to be unique. */
  textures?: Record<string, [number, number, (g: Ctx) => void]>;
  units?: Partial<Record<UnitKind, (r: Renderer, u: Unit, x: number, y: number, sim: Sim) => void>>;
  /** Instead of the usual dust when a unit of this kind is gone */
  broken?: Partial<Record<UnitKind, (r: Renderer, e: { x: number; y: number }) => void>>;
  brokenSounds?: Partial<Record<UnitKind, (s: Sound) => void>>;
  /** Effects at the moment an ability is used */
  /** strength: that of the event, above 0 also marks a second press that did something of its own (see Kit.recasts) */
  abilities?: Partial<Record<AbilityId, (r: Renderer, e: { x: number; y: number; strength?: number }, p: Player) => void>>;
  sounds?: Partial<Record<AbilityId, (s: Sound, strength: number) => void>>;
  /** Instead of muzzle flash, smoke and shell. a: direction */
  shots?: Partial<Record<WeaponId, (r: Renderer, e: { x: number; y: number; a: number }) => void>>;
  shotSounds?: Partial<Record<WeaponId, (s: Sound) => void>>;
  /** How what a weapon or ability shoots looks in the air, instead of a glowing line */
  bullets?: Partial<Record<WeaponId | AbilityId, (r: Renderer, x: number, y: number, a: number, k: number) => void>>;
  /** Every event of the simulation */
  events?: (r: Renderer, sim: Sim, e: GameEvent) => void;
  /** A zombie died, for every living player with this character */
  kill?: (r: Renderer, e: { x: number; y: number }, p: Player) => void;
  /** Like frame, but for every player, for abilities that others may have as well */
  every?: NonNullable<Look['frame']>;
  /** Every frame after the usual pose, for every player with this character. v.off is a second weapon, hidden unless this shows it. */
  frame?: (r: Renderer, sim: Sim, p: Player, v: PlayerView, x: number, y: number, dt: number) => void;
}
