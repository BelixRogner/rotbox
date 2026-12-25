import type { AbilityId, UnitKind, WeaponId, ZoneKind } from '../../sim/content';
import type { Player, Sim } from '../../sim/sim';
import type { Unit, Zone } from '../../sim/units';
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
  units?: Partial<Record<UnitKind, (r: Renderer, u: Unit, x: number, y: number) => void>>;
  /** Instead of the usual drawing of something on the ground, every frame */
  zones?: Partial<Record<ZoneKind, (r: Renderer, z: Zone, sim: Sim) => void>>;
  /** A shield of this character took a hit, how: see the block event */
  blocked?: (r: Renderer, p: Player, how: 0 | 1 | 2) => void;
  /** Effects at the moment an ability is used */
  abilities?: Partial<Record<AbilityId, (r: Renderer, e: { x: number; y: number }, p: Player) => void>>;
  sounds?: Partial<Record<AbilityId, (s: Sound) => void>>;
  /** Instead of muzzle flash, smoke and shell. a: direction */
  shots?: Partial<Record<WeaponId, (r: Renderer, e: { x: number; y: number; a: number }) => void>>;
  shotSounds?: Partial<Record<WeaponId, (s: Sound) => void>>;
  /** How what a weapon or ability shoots looks in the air, instead of a glowing line */
  bullets?: Partial<Record<WeaponId | AbilityId, (r: Renderer, x: number, y: number, a: number) => void>>;
  /** Every frame after the usual pose, for every player with this character. v.off is a second weapon, hidden unless this shows it. */
  frame?: (r: Renderer, sim: Sim, p: Player, v: PlayerView, x: number, y: number, dt: number) => void;
}
