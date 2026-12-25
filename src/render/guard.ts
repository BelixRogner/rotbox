/**
 * How a shield is carried: worn on the left forearm, brought to the front to block, pushed out in a bash, and back
 * to exactly where it was. Only calculation, in the frame of the player like melee.ts. A raised shield blocks at
 * once, so it is up within a few frames. The heavier it is, the slower it sinks.
 */
import type { WeaponId } from '../sim/content';

interface Carry {
  /** Seconds until it is up, and until it is down again */
  up: number; down: number;
  /** How far in front it is held, and how far a bash pushes it out from there */
  ahead: number; push: number;
  /** How much of a blocked hit it gives way to */
  give: number;
}
const CARRY: Partial<Record<WeaponId, Carry>> = {
  // On an outstretched fist, quick as a slap
  buckler: { up: 0.05, down: 0.16, ahead: 31, push: 9, give: 9 },
  kite: { up: 0.065, down: 0.22, ahead: 27, push: 9, give: 6 },
  // Thrust forward with its spikes
  spiked: { up: 0.055, down: 0.2, ahead: 28, push: 13, give: 5 },
  // Set down like a door, hardly anything moves it
  tower: { up: 0.085, down: 0.32, ahead: 25, push: 7, give: 3 },
};
/** Where it hangs on the arm, as distance and angle from the middle */
const WORN = { far: 18.1, a: -1.68, turn: -Math.PI / 2 };
/** Seconds for a bash to get out and back in, for giving way to a hit, and for taking the shield up after it was broken */
const RUSH = 0.05, RUSH_BACK = 0.2, HIT = 0.16, TAKE = 0.15;

export interface Guard {
  /** 0..1: raised, pushed out, on the arm at all */
  up: number; rush: number; held: number;
  /** Seconds since the last blocked hit */
  hit: number;
  /** What is seen: place, angle, size and the left hand */
  x: number; y: number; a: number; size: number; hx: number; hy: number;
  /** What it does to the body */
  twist: number; lean: number;
}
export const createGuard = (): Guard => ({ up: 0, rush: 0, held: 0, hit: Infinity, x: 0, y: 0, a: 0, size: 1, hx: 0, hy: 0, twist: 0, lean: 0 });

const ease = (s: number) => s * s * (3 - 2 * s);
const toward = (v: number, on: boolean, up: number, down: number) => Math.min(1, Math.max(0, v + (on ? up : -down)));

export interface GuardState { raised: boolean; bashing: boolean; broken: boolean }

/** Goes on by dt seconds, 0 changes nothing. */
export function stepGuard(g: Guard, id: WeaponId, s: GuardState, dt: number): void {
  const c = CARRY[id] ?? CARRY.kite!;
  g.held = toward(g.held, !s.broken, dt / TAKE, dt / 0.06);
  g.up = toward(g.up, s.raised && !s.broken, dt / c.up, dt / c.down);
  g.rush = toward(g.rush, s.bashing && !s.broken, dt / RUSH, dt / RUSH_BACK);
  g.hit += dt;
  // Up in a swing around the shoulder: it arrives with speed and is let down gently
  const up = ease(g.up), rush = ease(g.rush), k = Math.min(1, g.hit / HIT), give = g.hit < HIT ? c.give * Math.sin(Math.PI * k ** 0.45) * up : 0;
  const far = WORN.far + (c.ahead - WORN.far) * up + c.push * rush - give, a = WORN.a * (1 - up);
  g.x = Math.cos(a) * far; g.y = Math.sin(a) * far - up;
  g.a = WORN.turn * (1 - up);
  g.size = (1 + 0.25 * up) * (0.4 + 0.6 * ease(g.held));
  // The forearm lies across the inside
  const cos = Math.cos(g.a), sin = Math.sin(g.a);
  g.hx = g.x - 2 * cos - 3 * sin; g.hy = g.y - 2 * sin + 3 * cos;
  g.twist = 0.18 * up + 0.3 * rush; g.lean = 2 * up + 6 * rush - give * 0.4;
}
