/** The music: which track belongs to which moment, and a player that loops them without a gap and fades from one to the next. */
import { isBossWave } from './sim/content';
import type { Phase } from './sim/sim';
import bossUrl from './music/boss.ogg?url';
import menuUrl from './music/menu.ogg?url';
import waveUrl from './music/wave.ogg?url';
import CREDITS from './music/tracks.json';

export type Track = 'menu' | 'wave' | 'boss';
export const TRACKS: readonly Track[] = ['menu', 'wave', 'boss'];
export { CREDITS };

// ── What to play ───────────────────────────────────────────────────

export interface Situation {
  /** Nobody plays: the demo runs behind the menus */
  demo: boolean;
  phase: Phase;
  wave: number;
  /** Lab only: whether there is or just was somebody to fight. null: not in the lab. */
  fight: boolean | null;
  /** Arena only: whether the ring has begun to close in this round. null: not in the arena. */
  ring: boolean | null;
  /** Seconds since the end of the game */
  over: number;
}
/** The closing sound has this long for itself */
export const OVER_SECONDS = 1.6;

const waveTrack = (wave: number): Track => (isBossWave(wave) ? 'boss' : 'wave');
/** A round of the arena gets serious with the ring, whatever its number is */
const fightTrack = (s: Situation): Track => (s.ring === null ? waveTrack(s.wave) : s.ring ? 'boss' : 'wave');

/** The track of a situation, null for silence */
export function trackFor(s: Situation): Track | null {
  if (s.demo) return 'menu';
  if (s.fight !== null) return s.fight ? 'wave' : 'menu';
  switch (s.phase) {
    case 'wave': case 'cleared': return fightTrack(s);
    case 'over': return s.over < OVER_SECONDS ? null : 'menu';
    default: return 'menu';
  }
}
/** What probably comes after that, to have it ready in time */
export function trackAfter(s: Situation): Track {
  if (s.demo || s.fight === false) return 'wave';
  if (s.phase === 'shop') return s.ring === null ? waveTrack(s.wave + 1) : 'wave';
  return s.phase === 'wave' && s.ring === false ? 'boss' : 'menu';
}

// ── How it sounds ──────────────────────────────────────────────────

export interface Shape { cutoff: number; level: number }
const OPEN = 18000;
/** Few zombies: quieter and dull. Many: loud and bright. */
export function shapeOf(track: Track, intensity: number, muffled: boolean): Shape {
  if (muffled) return { cutoff: 420, level: 0.5 };
  if (track === 'menu') return { cutoff: OPEN, level: 1 };
  // A boss is never a quiet moment
  const n = Math.max(track === 'boss' ? 0.7 : 0, Math.min(1, intensity));
  return { cutoff: 900 * (OPEN / 900) ** n, level: 0.6 + 0.4 * n };
}

export const FADE_SECONDS = 1.6;
/** Gain at a point of the fade, 0 to 1. Both sides together always have the same power. */
export const equalPower = (level: number): number => Math.sin((Math.max(0, Math.min(1, level)) * Math.PI) / 2);

export interface Scene {
  track: Track | null;
  next: Track;
  intensity: number;
  muffled: boolean;
}

/** A track that can be heard */
interface Voice {
  source: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode;
  /** Context time at which the loop would have been at its beginning */
  origin: number;
  level: number; shape: Shape;
}

const URLS: Record<Track, string> = { menu: menuUrl, wave: waveUrl, boss: bossUrl };

export class Music {
  private ctx: BaseAudioContext | null = null;
  private out!: AudioNode;
  private loading = false;
  private last = 0;
  /** The compressed files. They stay, the decoded audio is a hundred times as large and only there while it is needed. */
  private readonly files = new Map<Track, ArrayBuffer>();
  private readonly failed = new Set<Track>();
  private readonly decoding = new Set<Track>();
  private readonly buffers = new Map<Track, AudioBuffer>();
  private readonly voices = new Map<Track, Voice>();
  /** Seconds into the loop where a track goes on */
  private readonly positions = new Map<Track, number>();

  constructor(private readonly get: (track: Track) => Promise<ArrayBuffer> = async (track) => {
    const answer = await fetch(URLS[track], { priority: 'low' });
    if (!answer.ok) throw new Error(`${track}: ${answer.status}`);
    return answer.arrayBuffer();
  }) {}

  attach(ctx: BaseAudioContext, out: AudioNode): void {
    this.ctx = ctx;
    this.out = out;
    this.last = ctx.currentTime;
  }

  /** A new game: its tracks start from the beginning */
  rewind(): void {
    for (const track of ['wave', 'boss'] as const) { this.stop(track); this.positions.delete(track); }
  }

  /** Seconds into the loop: where a track is, or where it would go on */
  place(track: Track): number {
    const v = this.voices.get(track);
    return v ? this.position(track, v) : this.positions.get(track) ?? 0;
  }
  /** The track could not be loaded */
  isMissing(track: Track): boolean { return this.failed.has(track); }

  // For the sound lab, the game itself only knows scenes

  /** Goes on somewhere else in the loop, without a fade */
  seek(track: Track, seconds: number): void {
    const v = this.voices.get(track), { length } = CREDITS[track];
    this.cut(track);
    this.positions.set(track, ((seconds % length) + length) % length);
    if (v) this.start(track, v.shape, v.level);
  }
  /** Silence right away. Every track goes on from here later. */
  halt(): void {
    for (const track of [...this.voices.keys()]) this.cut(track);
  }
  /** Where all tracks are, to bring them back there */
  bookmarks(): ReadonlyMap<Track, number> {
    return new Map(TRACKS.filter((t) => this.voices.has(t) || this.positions.has(t)).map((t) => [t, this.place(t)]));
  }
  recall(bookmarks: ReadonlyMap<Track, number>): void {
    this.halt();
    this.positions.clear();
    for (const [track, at] of bookmarks) this.positions.set(track, at);
  }

  /** For tests */
  get state() {
    return {
      files: [...this.files.keys()], failed: [...this.failed],
      decoded: Object.fromEntries([...this.buffers].map(([t, b]) => [t, b.length * b.numberOfChannels * 4])),
      playing: Object.fromEntries([...this.voices].map(([t, v]) => [t, { fade: v.level, position: this.position(t, v), ...v.shape }])),
    };
  }

  /** Call it once per frame. null: the music is off, nothing is loaded for it. */
  update(scene: Scene | null): void {
    if (scene) void this.load(scene.track ?? 'menu');
    const { ctx } = this;
    if (!ctx) return;
    // After a hiccup the fade goes on instead of being over
    const dt = Math.min(0.1, Math.max(0, ctx.currentTime - this.last));
    this.last = ctx.currentTime;
    const track = scene?.track ?? null;
    if (scene) for (const t of [track, scene.next]) if (t) void this.decode(t);
    if (track && !this.voices.has(track) && this.buffers.has(track)) this.start(track, shapeOf(track, scene!.intensity, scene!.muffled));
    // While the wanted one is still on its way, the old one plays on
    const waits = track !== null && !this.voices.has(track) && !this.failed.has(track);
    for (const [t, v] of this.voices) {
      if (t === track || !waits) v.level = Math.max(0, Math.min(1, v.level + (t === track ? dt : -dt) / FADE_SECONDS));
      if (t !== track && v.level === 0) { this.stop(t); continue; }
      this.form(v, t === track ? shapeOf(t, scene!.intensity, scene!.muffled) : v.shape, dt);
    }
    for (const t of this.buffers.keys()) if (!this.voices.has(t) && (!scene || (t !== track && t !== scene.next))) this.buffers.delete(t);
  }

  /** Fetches the files one after the other, the most urgent one first */
  private async load(first: Track): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    for (const track of new Set([first, ...TRACKS])) {
      try { this.files.set(track, await this.get(track)); } catch { this.failed.add(track); }
    }
  }

  private async decode(track: Track): Promise<void> {
    const file = this.files.get(track);
    if (!file || this.buffers.has(track) || this.decoding.has(track) || this.failed.has(track)) return;
    this.decoding.add(track);
    // Decoding takes the data away, hence the copy
    try { this.buffers.set(track, await this.ctx!.decodeAudioData(file.slice(0))); } catch { this.failed.add(track); }
    this.decoding.delete(track);
  }

  private start(track: Track, shape: Shape, level = 0): void {
    const c = this.ctx!, source = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain(), { start, length } = CREDITS[track];
    const at = this.positions.get(track) ?? 0;
    // The file has more of the loop on both sides, so whatever the codec does at the ends stays outside
    source.buffer = this.buffers.get(track)!;
    source.loop = true;
    source.loopStart = start;
    source.loopEnd = start + length;
    filter.type = 'lowpass';
    filter.frequency.value = shape.cutoff;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(this.out);
    source.start(0, start + at);
    this.voices.set(track, { source, filter, gain, origin: c.currentTime - at, level, shape });
  }

  private stop(track: Track): void {
    const v = this.voices.get(track);
    if (!v) return;
    this.positions.set(track, this.position(track, v));
    v.source.stop();
    v.source.disconnect();
    v.gain.disconnect();
    this.voices.delete(track);
  }

  /** Stops without a click, in a moment too short to be a fade */
  private cut(track: Track): void {
    const v = this.voices.get(track), now = this.ctx?.currentTime ?? 0;
    if (!v) return;
    this.positions.set(track, this.position(track, v));
    v.gain.gain.cancelScheduledValues(now);
    v.gain.gain.setTargetAtTime(0, now, 0.01);
    v.source.stop(now + 0.08);
    this.voices.delete(track);
  }

  private position(track: Track, v: Voice): number {
    return (this.ctx!.currentTime - v.origin) % CREDITS[track].length;
  }

  private form(v: Voice, to: Shape, dt: number): void {
    const k = 1 - Math.exp(-dt / 0.35), now = this.ctx!.currentTime;
    v.shape = { cutoff: v.shape.cutoff * (to.cutoff / v.shape.cutoff) ** k, level: v.shape.level + (to.level - v.shape.level) * k };
    v.filter.frequency.setTargetAtTime(v.shape.cutoff, now, 0.02);
    v.gain.gain.setTargetAtTime(equalPower(v.level) * v.shape.level, now, 0.02);
  }
}
