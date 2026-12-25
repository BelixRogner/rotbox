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
  /** Both weapons at once, one button each, each with its own reload (reload and reload2 of the player) */
  akimbo?: boolean;
  /** An ability has just been used, whichever it was */
  used?: (sim: Sim, p: Player, id: AbilityId, tier: number) => void;
  /** Every tick for every living player, whoever they are: for abilities that last. Also part of the prediction. */
  lasting?: (sim: Sim, p: Player) => void;
  /** At the beginning of every wave */
  wave?: (sim: Sim, p: Player) => void;
  /** A zombie was killed at this place */
  kill?: (sim: Sim, p: Player, x: number, y: number) => void;
  /** Damage about to be taken from this direction. Returns what is left of it, 0 = nothing happened. by: player, -1 = zombie */
  hurt?: (sim: Sim, p: Player, damage: number, fromX: number, fromY: number, by: number) => number;
}
