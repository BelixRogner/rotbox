/** Graphics settings of this browser. They change the picture only, never the simulation. */
export const FPS_LIMITS = [0, 120, 60, 40, 30] as const; // 0 = as fast as the display
export const RESOLUTIONS = [100, 75, 60, 50] as const; // percent of the display's pixels per side
export const EFFECTS = ['high', 'low'] as const;

export interface GraphicsSettings {
  fps: (typeof FPS_LIMITS)[number];
  resolution: (typeof RESOLUTIONS)[number];
  effects: (typeof EFFECTS)[number];
}
export const DEFAULT_GRAPHICS: GraphicsSettings = { fps: 0, resolution: 100, effects: 'high' };
/** Phones and tablets have so many small pixels that nobody misses a quarter of them, the battery least of all */
export const HANDHELD_GRAPHICS: GraphicsSettings = { ...DEFAULT_GRAPHICS, resolution: 75 };

const pick = <T>(options: readonly T[], value: unknown, fallback: T): T => (options.includes(value as T) ? (value as T) : fallback);

/** From storage. Anything unknown becomes the default, see HANDHELD_GRAPHICS. */
export function readGraphics(json: string | null, usual = DEFAULT_GRAPHICS): GraphicsSettings {
  let g: Partial<GraphicsSettings> | null = null;
  try { g = JSON.parse(json ?? 'null') as Partial<GraphicsSettings> | null; } catch { /* broken storage */ }
  return {
    fps: pick(FPS_LIMITS, g?.fps, usual.fps),
    resolution: pick(RESOLUTIONS, g?.resolution, usual.resolution),
    effects: pick(EFFECTS, g?.effects, usual.effects),
  };
}

export function next<T>(options: readonly T[], value: T, step: number): T {
  return options[(options.indexOf(value) + step + options.length) % options.length]!;
}

/** Skips frames of the display, so that on average no more than the limit are drawn */
export class FrameLimiter {
  private due = 0;

  /** Whether to draw the frame at this time (ms) */
  ready(now: number, fps: number): boolean {
    if (!fps) return true;
    const interval = 1000 / fps;
    // Displays are not exact: a frame that comes a little early still counts
    if (now < this.due - Math.min(2, interval / 4)) return false;
    // On time: keep the rhythm. Late: start a new one instead of catching up.
    this.due = now - this.due > interval ? now + interval : this.due + interval;
    return true;
  }
}
