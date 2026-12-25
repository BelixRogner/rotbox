/**
 * The "try it" scenes of the lab: one click sets up the enemies that show what something is good for.
 * Like everything in lab.ts they change the simulation from the outside.
 */
import type { BotSkill } from './bot';
import { Z_BLOATER, Z_BRUTE, Z_RUNNER, Z_SPITTER, Z_WALKER, abilitySlot, weapon, type AbilityId, type CharacterId, type WeaponId, CHARACTERS } from './content';
import { addOpponent, clearEnemies, opponents, refill, removeOpponent, setFrozen, spawnGroup } from './lab';
import type { Sim } from './sim';

export interface Scene {
  /** [type of zombie, how many] */
  spawn: readonly (readonly [number, number])[];
  /** A computer player that hunts the player */
  opponent?: BotSkill;
  /** Enemies stand still and do not attack */
  frozen?: boolean;
}

export const SCENES = {
  crowd: { spawn: [[Z_WALKER, 36], [Z_RUNNER, 8], [Z_BLOATER, 3]] },
  spitters: { spawn: [[Z_SPITTER, 9], [Z_WALKER, 6]] },
  brute: { spawn: [[Z_BRUTE, 1]] },
  mixed: { spawn: [[Z_WALKER, 10], [Z_RUNNER, 5], [Z_SPITTER, 2], [Z_BRUTE, 1]] },
  targets: { spawn: [[Z_WALKER, 12]], frozen: true },
  duel: { spawn: [], opponent: 'normal' },
} as const satisfies Record<string, Scene>;
export type SceneId = keyof typeof SCENES;

/** Clears the arena and puts the enemies of a scene there. Killed enemies come back. Weapons, items and invulnerability stay. */
export function playScene(sim: Sim, pid: number, id: SceneId): void {
  const scene: Scene = SCENES[id];
  clearEnemies(sim);
  for (const p of opponents(sim)) removeOpponent(sim, p.id);
  sim.bn = 0;
  sim.grenades = [];
  sim.units = [];
  sim.zones = [];
  sim.coins = [];
  refill(sim, pid);
  for (const [type, amount] of scene.spawn) spawnGroup(sim, pid, type, amount);
  setFrozen(sim, !!scene.frozen);
  sim.lab!.endless = true;
  if (scene.opponent) addOpponent(sim, scene.opponent);
}

/** What shows best what a weapon does */
export function weaponScene(id: WeaponId): SceneId {
  const d = weapon(id);
  if (d.kind === 'shield') return 'spitters';
  if (d.blast || d.flame || d.trail || (d.arc ?? 0) >= 2 || (d.pellets ?? 1) > 2) return 'crowd';
  if ((d.pierce ?? 0) >= 2) return 'targets';
  if (d.damage >= 60) return 'brute';
  return 'mixed';
}

/** Utilities that are not for getting away but show best against something else */
const UTILITY_SCENES: Partial<Record<AbilityId, SceneId>> = { bash: 'spitters' }; // the shield is up during the rush and stops their spit

/** Utilities are for getting away, so something has to be after the player */
export function abilityScene(id: AbilityId): SceneId {
  if (abilitySlot(id) === 0) return UTILITY_SCENES[id] ?? 'mixed';
  return 'crowd';
}

export function characterScene(id: CharacterId): SceneId {
  return (CHARACTERS[id].slots[1] as readonly string[]).includes('shield') ? 'spitters' : 'mixed';
}
