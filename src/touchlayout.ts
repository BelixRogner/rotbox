/** Where the controls for the fingers are, and the settings that belong to them. No DOM in here. */

/** The round buttons. fire2 does the same as fire, for the other hand. */
export const THUMBS = ['fire', 'weapon2', 'ability1', 'ability2', 'reload', 'fire2'] as const;
export type ThumbId = (typeof THUMBS)[number];
/** What can be arranged: the buttons and the resting place of the walking stick */
export const PARTS = [...THUMBS, 'stick'] as const;
export type PartId = (typeof PARTS)[number];

/**
 * A place seen from the closest edges, so that it stays with the thumb whatever the size of the window: distance of the
 * middle from the left or right and from the top or bottom, in units, see unitOf. size: 1 = as usual.
 * Always as for the right hand, left-handed players see all of it mirrored.
 */
export interface Place { side: 'left' | 'right'; x: number; end: 'top' | 'bottom'; y: number; size: number }
export type Places = Record<PartId, Place>;

export const SIZES = [80, 100, 120, 140] as const; // percent
export const OPACITIES = [100, 80, 60, 40, 20] as const; // percent

export interface TouchSettings {
  /** Turns whoever fires without aiming towards the nearest zombie. Off unless somebody wants it: everybody aims on their own. */
  help: boolean;
  size: (typeof SIZES)[number];
  opacity: (typeof OPACITIES)[number];
  /** The second fire button */
  second: boolean;
  /** Walks with the right hand and fires with the left */
  mirrored: boolean;
  /** Only what somebody has moved or resized */
  places: Partial<Places>;
}
export const DEFAULT_TOUCH: TouchSettings = { help: false, size: 100, opacity: 80, second: false, mirrored: false, places: {} };

const at = (side: Place['side'], x: number, y: number): Place => ({ side, x, end: 'bottom', y, size: 1 });
/** The large button under the thumb, the others around it */
export const USUAL: Places = {
  fire: at('right', 84, 84), weapon2: at('right', 178, 50), ability1: at('right', 168, 126), ability2: at('right', 110, 182), reload: at('right', 40, 178),
  fire2: at('left', 62, 210), stick: at('left', 110, 100),
};
/** Radius in units */
const RADIUS: Record<PartId, number> = { fire: 44, weapon2: 30, ability1: 30, ability2: 30, reload: 26, fire2: 30, stick: 56 };
/** Nothing gets smaller than a fingertip: 44 pixels across */
const LEAST = 22;
/** How much a single button can grow and shrink */
export const PART_SIZE = { min: 0.7, max: 1.8, step: 0.1 } as const;
/** The walking stick appears within this share of the width */
export const WALK_SHARE = 0.45;

/** The window and how much of it is taken at each edge, e.g. by the camera of a phone */
export interface Frame { w: number; h: number; left: number; right: number; top: number; bottom: number }
export interface Circle { x: number; y: number; r: number }

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/** Pixels per unit. Tablets get larger buttons, and everything has room next to each other and below the menu button. */
export function unitOf(s: Pick<TouchSettings, 'size'>, f: Frame): number {
  const w = f.w - f.left - f.right, h = f.h - f.top - f.bottom;
  return Math.max(0.5, Math.min((clamp(Math.min(w, h) / 390, 0.85, 1.3) * s.size) / 100, w / 376, (h - 64) / 242));
}

/** Where a part is in the window. It never leaves it. */
export function circleOf(part: PartId, s: TouchSettings, f: Frame): Circle {
  const p = s.places[part] ?? USUAL[part], unit = unitOf(s, f), r = Math.max(LEAST, RADIUS[part] * p.size * unit);
  const fromLeft = (p.side === 'left') !== s.mirrored;
  const x = fromLeft ? f.left + p.x * unit : f.w - f.right - p.x * unit;
  const y = p.end === 'top' ? f.top + p.y * unit : f.h - f.bottom - p.y * unit;
  return { r, ...inside(x, y, r, f) };
}
/** Moves a middle so that the whole circle is in the window */
function inside(x: number, y: number, r: number, f: Frame): { x: number; y: number } {
  return { x: clamp(x, f.left + r, Math.max(f.left + r, f.w - f.right - r)), y: clamp(y, f.top + r, Math.max(f.top + r, f.h - f.bottom - r)) };
}

/** The place of a part whose middle somebody has dragged to this pixel */
export function placeAt(part: PartId, x: number, y: number, s: TouchSettings, f: Frame): Place {
  const unit = unitOf(s, f), { r } = circleOf(part, s, f), to = inside(x, y, r, f);
  const left = to.x - f.left, right = f.w - f.right - to.x, top = to.y - f.top, bottom = f.h - f.bottom - to.y;
  const nearLeft = left < right, nearTop = top < bottom, round = (v: number) => Math.round((v / unit) * 10) / 10;
  return {
    side: nearLeft !== s.mirrored ? 'left' : 'right', x: round(nearLeft ? left : right),
    end: nearTop ? 'top' : 'bottom', y: round(nearTop ? top : bottom), size: s.places[part]?.size ?? 1,
  };
}
export function resized(part: PartId, step: number, s: TouchSettings): Place {
  const p = s.places[part] ?? USUAL[part];
  return { ...p, size: clamp(Math.round((p.size + step * PART_SIZE.step) * 10) / 10, PART_SIZE.min, PART_SIZE.max) };
}

/** Is this where the walking stick appears? */
export const isWalkArea = (x: number, w: number, mirrored: boolean): boolean => (mirrored ? w - x : x) < w * WALK_SHARE;

/** So many pixels at both sides belong to the thumbs. The camera keeps the player between them. */
export const thumbRoom = (s: TouchSettings, f: Frame): number => 212 * unitOf(s, f) + Math.max(f.left, f.right);

const pick = <T>(options: readonly T[], value: unknown, fallback: T): T => (options.includes(value as T) ? (value as T) : fallback);
function readPlace(p: Partial<Place> | null | undefined): Place | null {
  const number = (v: unknown, max: number): v is number => typeof v === 'number' && v >= 0 && v <= max;
  if (!p || (p.side !== 'left' && p.side !== 'right') || (p.end !== 'top' && p.end !== 'bottom') || !number(p.x, 5000) || !number(p.y, 5000) || !number(p.size, 10)) return null;
  return { side: p.side, x: p.x, end: p.end, y: p.y, size: clamp(p.size, PART_SIZE.min, PART_SIZE.max) };
}
/** From storage. Anything unknown becomes the default. */
export function readTouch(json: string | null): TouchSettings {
  let g: Partial<TouchSettings> | null = null;
  try { g = JSON.parse(json ?? 'null') as Partial<TouchSettings> | null; } catch { /* broken storage */ }
  const on = (v: unknown, usual: boolean) => (typeof v === 'boolean' ? v : usual), places: Partial<Places> = {};
  for (const part of PARTS) {
    const p = readPlace(g?.places?.[part]);
    if (p) places[part] = p;
  }
  return {
    help: on(g?.help, DEFAULT_TOUCH.help), size: pick(SIZES, g?.size, DEFAULT_TOUCH.size), opacity: pick(OPACITIES, g?.opacity, DEFAULT_TOUCH.opacity),
    second: on(g?.second, DEFAULT_TOUCH.second), mirrored: on(g?.mirrored, DEFAULT_TOUCH.mirrored), places,
  };
}
