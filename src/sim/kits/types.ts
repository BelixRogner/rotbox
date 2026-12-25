import type { AbilityId } from '../content';
import type { Player, PlayerInput, Sim } from '../sim';

/**
 * What makes a character special beyond numbers. Each has its own file next to this one.
 * Abilities belong to whoever has bought them. The hooks belong to the character.
 *
 * abilities, step and attack also run as prediction in the browser: there sim.replica is true, and they must not
 * change anything but their own player. addUnit, addZone and hurtZombie take care of that themselves.
 */
export interface Kit {
  /** Runs when the key is pressed and the ability is ready. The cooldown and the event are done by the caller. */
  abilities: Partial<Record<AbilityId, (sim: Sim, p: Player, tier: number, power: number) => void>>;
  /** Every tick while alive, before the weapons. pressed: buttons that went down just now */
  step?: (sim: Sim, p: Player, input: PlayerInput, pressed: number) => void;
  /**
   * While p.form > 0 and this is the utility in use: instead of walking, attacking and the special. It moves the player
   * itself and runs the timer down. Like abilities it belongs to whoever has bought the ability.
   */
  forms?: Partial<Record<AbilityId, (sim: Sim, p: Player, mx: number, my: number, pressed: number) => void>>;
  /** Factors on walking speed, attack rate and damage of this character. Only from the player: also part of the prediction. */
  vigor?: (p: Player) => { speed: number; attack: number; damage: number };
  /** At the beginning of every wave */
  wave?: (sim: Sim, p: Player) => void;
  /** A zombie was killed at this place */
  kill?: (sim: Sim, p: Player, x: number, y: number) => void;
  /** Damage about to be taken from this direction. Returns what is left of it, 0 = nothing happened. by: player, -1 = zombie */
  hurt?: (sim: Sim, p: Player, damage: number, fromX: number, fromY: number, by: number) => number;
}
