/** What the fingers on the field mean: one walks, others press buttons and aim by dragging. No DOM in here. */
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, BTN_RELOAD, BTN_SECONDARY } from './sim/sim';
import type { ThumbId } from './touchlayout';

export const BITS: Record<ThumbId, number> = { fire: BTN_PRIMARY, fire2: BTN_PRIMARY, weapon2: BTN_SECONDARY, ability1: BTN_ABILITY1, ability2: BTN_ABILITY2, reload: BTN_RELOAD };
/** Buttons that the aiming help listens to */
const ATTACKS = BTN_PRIMARY | BTN_SECONDARY;

/** All of them are sticks. walk: where the walking stick appears, look: the free area that only aims */
export type Grip = ThumbId | 'walk' | 'look';
interface Point { x: number; y: number }
export interface Finger { grip: Grip; bit: number; /** Middle of its stick, follows when the finger goes too far */ from: Point; at: Point; /** Where it aims, null before it was dragged */ dir: Point | null }

/** In units: how far a stick goes, and how far a finger may tremble before it counts */
export const STICK = { radius: 56, still: 7, full: 40, aim: 13 } as const;
/** Milliseconds for which the aim stays after the finger is gone, so that tapping does not turn the player back and forth */
const LINGER = 250;

/** A stick is dragged along when the finger goes further than its radius */
export function follow(from: Point, at: Point, radius: number): Point {
  const dx = at.x - from.x, dy = at.y - from.y, d = Math.hypot(dx, dy);
  return d <= radius ? from : { x: at.x - (dx / d) * radius, y: at.y - (dy / d) * radius };
}
/** Direction and speed of the walking stick, length 0 to 1 */
export function push(from: Point, at: Point, unit: number): readonly [number, number] {
  const dx = at.x - from.x, dy = at.y - from.y, d = Math.hypot(dx, dy) / unit;
  if (d <= STICK.still) return [0, 0];
  const by = Math.min(1, (d - STICK.still) / (STICK.full - STICK.still)) / (d * unit);
  return [dx * by, dy * by];
}

export class Fingers {
  /** By the number of the pointer, in the order they came down */
  readonly down = new Map<number, Finger>();
  /** Pixels per unit */
  unit = 1;
  /** Buttons that went down since the last look, so that short taps are not lost */
  private tapped = 0;
  /** The finger that was lifted last. seen: the simulation knows that its button is up, bows and grenades fly in that very step */
  private lifted: { bit: number; dir: Point | null; until: number; seen: boolean } | null = null;

  /** False if it does nothing: there is only one walking stick */
  press(id: number, grip: Grip, x: number, y: number): boolean {
    if (grip === 'walk' && this.of('walk')) return false;
    const bit = grip === 'walk' || grip === 'look' ? 0 : BITS[grip];
    this.down.set(id, { grip, bit, from: { x, y }, at: { x, y }, dir: null });
    this.tapped |= bit;
    return true;
  }
  move(id: number, x: number, y: number): void {
    const f = this.down.get(id);
    if (!f) return;
    f.at = { x, y };
    f.from = follow(f.from, f.at, STICK.radius * this.unit);
    const dx = x - f.from.x, dy = y - f.from.y, d = Math.hypot(dx, dy);
    // Back in the middle there is no direction, the last one stays
    if (f.grip !== 'walk' && d > STICK.aim * this.unit) f.dir = { x: dx / d, y: dy / d };
  }
  lift(id: number, now: number): void {
    const f = this.down.get(id);
    if (!f) return;
    this.down.delete(id);
    if (f.grip !== 'walk') this.lifted = { bit: f.bit, dir: f.dir, until: now + LINGER, seen: !f.bit || !!(this.held & f.bit) };
  }
  /** Everything is let go, and what is still on the screen does nothing any more */
  clear(): void {
    this.down.clear();
    this.tapped = 0;
    this.lifted = null;
  }

  of(grip: Grip): Finger | undefined { return [...this.down.values()].find((f) => f.grip === grip); }
  private get held(): number { return [...this.down.values()].reduce((all, f) => all | f.bit, 0); }

  /** Buttons that are down or were pressed since the last call */
  buttons(): number {
    const all = this.held | this.tapped;
    this.tapped = 0;
    return all;
  }
  walk(): readonly [number, number] {
    const f = this.of('walk');
    return f ? push(f.from, f.at, this.unit) : [0, 0];
  }
  /** Where to aim, null: nobody says so. The finger that came last decides, and one that has just been lifted until its button is up. */
  aim(now: number): Point | null {
    const { lifted } = this;
    if (lifted?.dir && !lifted.seen) return lifted.dir;
    const last = [...this.down.values()].reverse().find((f) => f.dir);
    return last?.dir ?? (lifted && now < lifted.until ? lifted.dir : null);
  }
  /** Somebody attacks, or did just now */
  attacks(now: number): boolean {
    const { lifted } = this;
    return !!(this.held & ATTACKS) || (!!lifted && !!(lifted.bit & ATTACKS) && (!lifted.seen || now < lifted.until));
  }
  /** What the simulation gets in this step */
  passed(buttons: number): void {
    if (this.lifted && !(buttons & this.lifted.bit)) this.lifted.seen = true;
  }
}
