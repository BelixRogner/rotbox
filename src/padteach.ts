/** Teaching a controller: one button or direction after the other, for those that the browser reports in a strange way. No DOM in here. */
import { AXES, PAD_BUTTONS, valueOf, type Axis, type Mapping, type PadButton, type RawPad, type Source, type Stick } from './pads';

/** ly: left stick down, and so on. The lower button comes first, from then on it skips. */
export const LESSONS = [...PAD_BUTTONS.filter((k) => k !== 'Home' && k !== 'Extra'), ...AXES] as const;
export type Lesson = (typeof LESSONS)[number];
/** took: learned. skipped: this one stays as it was. used: already stands for something else. stopped: given up. done: that was the last one */
export type Outcome = 'took' | 'skipped' | 'used' | 'stopped' | 'done';

const isStick = (l: Lesson): l is Axis => (AXES as readonly string[]).includes(l);
const CROSS: readonly string[] = ['Up', 'Down', 'Left', 'Right'], TRIGGERS: readonly string[] = ['LT', 'RT'];
/** An axis has to move this far to be meant, and be this close to its rest to count as released */
const FAR = 0.7, NEAR = 0.3;
/** The d-pad as one axis rests above 1 */
const isHat = (rest: number) => rest > 1.05;
/** So many milliseconds the lower button is held to give up */
export const GIVE_UP = 1000;

/** The same place, so it cannot stand for two things */
function same(a: Source, b: Source): boolean {
  if ('b' in a) return 'b' in b && a.b === b.b;
  if ('a' in a) return 'a' in b && a.a === b.a && Math.sign(a.d - a.r) === Math.sign(b.d - b.r);
  return 'h' in b && a.h === b.h && Math.abs(a.at - b.at) < 0.1;
}
const axisOf = (s: Source): number => ('a' in s ? s.a : 'h' in s ? s.h : -1);

export class Teacher {
  private at = 0;
  private readonly buttons: Partial<Record<PadButton, Source>> = {};
  private readonly sticks: Partial<Record<Axis, Stick>> = {};
  /** Where the axes are when nobody touches them */
  private readonly rest: number[];
  /** The same as it was at the beginning */
  private readonly start: readonly number[];
  /** Everything has to be released before the next one, also what was held at the beginning */
  private waiting = true;
  /** Since when the lower button is held, null: it is not */
  private since: number | null = null;

  /** auto: what stays for everything that is skipped */
  constructor(p: RawPad, private readonly auto: Mapping) { this.rest = [...p.axes]; this.start = [...p.axes]; }

  get lesson(): Lesson | null { return LESSONS[this.at] ?? null; }
  get step(): number { return this.at; }
  /** How far giving up is, 0 to 1 */
  givingUp(now: number): number { return this.since === null ? 0 : Math.min(1, (now - this.since) / GIVE_UP); }

  /** Call once per frame. null: nothing has happened */
  feed(p: RawPad, now: number): Outcome | null {
    const { lesson } = this;
    if (!lesson) return null;
    if (this.since !== null) return this.skipping(p, now);
    this.settle(p, lesson);
    if (this.waiting) { this.waiting = !this.released(p); return null; }
    const b = p.buttons.findIndex((x) => x.pressed), first = this.buttons.A;
    if (b >= 0 && first && same(first, { b })) { this.since = now; return null; }
    if (isStick(lesson)) return this.takeStick(p, lesson);
    const found = b >= 0 ? { b } : this.axis(p, lesson);
    if (!found) return null;
    this.waiting = true;
    if (Object.values(this.buttons).some((s) => same(s, found))) return 'used';
    this.buttons[lesson] = found;
    return this.next('took');
  }
  skip(): Outcome { this.waiting = true; return this.next('skipped'); }

  private next(outcome: Outcome): Outcome { return ++this.at < LESSONS.length ? outcome : 'done'; }

  private skipping(p: RawPad, now: number): Outcome | null {
    if (now - this.since! >= GIVE_UP) return 'stopped';
    if (valueOf(p, this.buttons.A) > 0.5) return null;
    this.since = null;
    return this.skip();
  }

  /**
   * Some axes say 0 until they are touched for the first time, wherever they really are. Triggers then turn out to
   * rest at -1, a d-pad above 1. What has been learned from them is put right.
   */
  private settle(p: RawPad, lesson: Lesson): void {
    p.axes.forEach((v, i) => {
      if (Math.abs(this.rest[i] ?? 0) > 0.05) return;
      const taken = Object.entries(this.buttons).filter(([, s]) => axisOf(s) === i) as [PadButton, Source][];
      const isTrigger = v < -0.9 && (TRIGGERS.includes(lesson) || taken.some(([k]) => TRIGGERS.includes(k)));
      if (!isHat(v) && !isTrigger) return;
      this.rest[i] = isHat(v) ? v : -1;
      for (const [k, s] of taken) if ('a' in s) this.buttons[k] = isHat(v) ? { h: i, at: s.d } : { ...s, r: -1 };
    });
  }
  private released(p: RawPad): boolean {
    return p.buttons.every((b) => !b.pressed) && p.axes.every((v, i) => isHat(v) || [this.rest[i]!, this.start[i]!].some((r) => Math.abs(v - r) < NEAR));
  }

  /** The axis that has moved the furthest */
  private moved(p: RawPad, from: readonly number[], use: (i: number) => boolean): { i: number; v: number; rest: number } | null {
    const all = p.axes.map((v, i) => ({ i, v, rest: from[i]! })).filter(({ i, v, rest }) => use(i) && Math.abs(v - rest) > (isHat(rest) ? 0.1 : FAR));
    return all.sort((a, b) => Math.abs(b.v - b.rest) - Math.abs(a.v - a.rest))[0] ?? null;
  }
  /** Only triggers and the d-pad may be axes, otherwise a stick touched by accident would count */
  private axis(p: RawPad, lesson: PadButton): Source | null {
    const cross = CROSS.includes(lesson);
    if (!cross && !TRIGGERS.includes(lesson)) return null;
    const m = this.moved(p, this.rest, (i) => cross || !isHat(this.rest[i]!));
    if (!m) return null;
    if (isHat(m.rest)) return { h: m.i, at: m.v };
    const r = Math.abs(m.rest) < 0.5 ? 0 : Math.sign(m.rest);
    // A trigger that rests at one end has to come more than half of the way
    return Math.abs(m.v - r) > FAR * (r ? 2 : 1) ? { a: m.i, d: r ? -r : Math.sign(m.v), r } : null;
  }
  private takeStick(p: RawPad, lesson: Axis): Outcome | null {
    const taken = new Set([...Object.values(this.buttons).map(axisOf), ...Object.values(this.sticks).map((s) => s.a)]);
    const m = this.moved(p, this.start, (i) => !taken.has(i) && !isHat(this.rest[i]!));
    if (!m) return null;
    this.sticks[lesson] = { a: m.i, s: m.v > m.rest ? 1 : -1 };
    this.waiting = true;
    return this.next('took');
  }

  /** What has been learned, null if that is nothing. Skipped ones keep their place, unless something else is there now. */
  get mapping(): Mapping | null {
    const { auto, buttons, sticks } = this, learned = Object.values(buttons), axes = new Set([...learned.map(axisOf), ...Object.values(sticks).map((s) => s.a)]);
    if (!learned.length && !Object.keys(sticks).length) return null;
    const keptButtons = Object.entries(auto.buttons).filter(([, s]) => !learned.some((l) => same(l, s)) && !Object.values(sticks).some((l) => l.a === axisOf(s)));
    const keptSticks = Object.entries(auto.sticks).filter(([, s]) => !axes.has(s.a));
    return { buttons: { ...Object.fromEntries(keptButtons), ...buttons }, sticks: { ...Object.fromEntries(keptSticks), ...sticks } };
  }
}
