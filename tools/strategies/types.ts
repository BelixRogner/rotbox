import type { CharacterId } from '../../src/sim/content';
import type { Sim } from '../../src/sim/sim';

export interface Decision {
  /** Moving direction, length 0..1 */
  mx: number;
  my: number;
  /** Aim in radians, rounded to 8 directions like the arrow keys. Without it players face where they walk. */
  aim?: number;
  /** Instead of aim: keep turning at this speed in rad/s without looking */
  spin?: number;
  /** BTN_* bits. Weapons are held, abilities tapped once per decision. */
  buttons: number;
}

export interface Strategy {
  /** Short, lower case, with dashes */
  name: string;
  /** What a player would have to do, in one sentence */
  idea: string;
  /** Use the automatic aiming of the game whenever a decision has no aim */
  autoAim?: boolean;
  /** Who is played, the all-rounder if missing. --char of the bench replaces it. */
  char?: CharacterId;
  /** A new player for every run, may keep notes between decisions */
  create(): {
    /** Asked every 0.15 s, takes effect 0.2 s later */
    decide(sim: Sim): Decision;
    /** Called once per shop. Buys through sim.buy(0, index, slot) and sim.reroll(0), the bench sets ready. */
    shop(sim: Sim): void;
  };
}
