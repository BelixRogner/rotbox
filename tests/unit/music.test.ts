import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_VOLUMES, VOLUME_STEPS, readVolumes, stepVolume, volumeGain } from '../../src/mixer';
import { CREDITS, FADE_SECONDS, Music, OVER_SECONDS, TRACKS, equalPower, shapeOf, trackAfter, trackFor, type Scene, type Situation, type Track } from '../../src/music';

const at = (s: Partial<Situation>): Situation => ({ demo: false, phase: 'wave', wave: 1, fight: null, ring: null, over: 0, ...s });

describe('Which track plays', () => {
  it('menu outside of fights, wave in waves, boss in every fifth', () => {
    const cases: [Partial<Situation>, Track | null, Track][] = [
      [{ demo: true, phase: 'wave', wave: 5 }, 'menu', 'wave'], // the demo behind the title
      [{ wave: 1 }, 'wave', 'menu'],
      [{ wave: 4, phase: 'cleared' }, 'wave', 'menu'],
      [{ wave: 4, phase: 'shop' }, 'menu', 'boss'],
      [{ wave: 5 }, 'boss', 'menu'],
      [{ wave: 5, phase: 'cleared' }, 'boss', 'menu'],
      [{ wave: 5, phase: 'shop' }, 'menu', 'wave'],
      [{ fight: false }, 'menu', 'wave'], // the lab
      [{ fight: true, wave: 5 }, 'wave', 'menu'],
      [{ ring: false, wave: 5 }, 'wave', 'boss'], // the arena: no bosses, but a ring
      [{ ring: true, wave: 4 }, 'boss', 'menu'],
      [{ ring: true, wave: 4, phase: 'cleared' }, 'boss', 'menu'],
      [{ ring: false, wave: 4, phase: 'shop' }, 'menu', 'wave'],
      [{ ring: false, phase: 'over', over: 0.5 }, null, 'menu'],
      [{ phase: 'over', over: 0.5 }, null, 'menu'], // the closing sound
      [{ phase: 'over', over: OVER_SECONDS }, 'menu', 'menu'],
    ];
    for (const [s, now, next] of cases) expect([trackFor(at(s)), trackAfter(at(s))], JSON.stringify(s)).toEqual([now, next]);
  });

  it('more zombies open the filter and raise the level, pauses muffle everything', () => {
    const [few, many] = [shapeOf('wave', 0.1, false), shapeOf('wave', 1, false)];
    expect(few.cutoff).toBeLessThan(many.cutoff / 4);
    expect(few.level).toBeLessThan(many.level);
    expect(shapeOf('wave', 7, false)).toEqual(many);
    expect(shapeOf('boss', 0, false).cutoff).toBeGreaterThan(5000);
    expect(shapeOf('menu', 0, false).level).toBe(1);
    for (const t of TRACKS) expect(shapeOf(t, 1, true).cutoff).toBeLessThan(500);
  });

  it('a crossfade always has the same power', () => {
    expect([equalPower(-1), equalPower(0), equalPower(2)]).toEqual([0, 0, 1]);
    for (let x = 0; x <= 1; x += 0.1) expect(equalPower(x) ** 2 + equalPower(1 - x) ** 2).toBeCloseTo(1);
  });
});

describe('Volumes', () => {
  it('ignore a broken storage', () => {
    for (const s of [null, 'nonsense', '[]', '{"music":11,"effects":-1}', '{"music":"3","effects":2.5}']) expect(readVolumes(s)).toEqual(DEFAULT_VOLUMES);
    expect(readVolumes('{"music":0,"effects":10}')).toEqual({ music: 0, effects: 10 });
  });
  it('stop at both ends, a click starts over', () => {
    expect([stepVolume(0, -1), stepVolume(10, 1), stepVolume(5, 1), stepVolume(10, 1, true), stepVolume(9, 1, true)]).toEqual([0, 10, 6, 0, 10]);
  });
  it('0 is silent, every step is louder, the music stays below the effects', () => {
    for (const bus of ['music', 'effects'] as const) {
      expect(volumeGain(bus, 0)).toBe(0);
      for (let v = 1; v <= VOLUME_STEPS; v++) expect(volumeGain(bus, v)).toBeGreaterThan(volumeGain(bus, v - 1));
    }
    expect(volumeGain('music', DEFAULT_VOLUMES.music)).toBeLessThan(volumeGain('effects', DEFAULT_VOLUMES.effects) / 2);
  });
});

// ── The player, with a context that only counts ────────────────────

function setup(get: (t: Track) => Promise<ArrayBuffer> = async () => new ArrayBuffer(8)) {
  const param = () => ({ value: 0, setTargetAtTime(v: number) { this.value = v; } });
  const node = () => ({ connect: (n: unknown) => n, disconnect() {}, start(_: number, offset: number) { starts.push(offset); }, stop() {}, gain: param(), frequency: param() });
  const starts: number[] = [];
  const ctx = { currentTime: 0, createBufferSource: node, createBiquadFilter: node, createGain: node, decodeAudioData: async () => ({ length: 10, numberOfChannels: 2 }) };
  const music = new Music(get);
  music.attach(ctx as unknown as BaseAudioContext, node() as unknown as AudioNode);
  const run = async (scene: Scene | null, seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) { ctx.currentTime += 0.05; music.update(scene); await new Promise((r) => { setImmediate(r); }); }
    return music.state;
  };
  return { run, starts, music };
}
const scene = (track: Track | null, next: Track): Scene => ({ track, next, intensity: 0.5, muffled: false });

describe('The player', () => {
  it('fades from one track to the next, goes on where it was, and starts a new game from the beginning', async () => {
    const { run, starts, music } = setup();
    let s = await run(scene('menu', 'wave'), 3);
    expect(Object.keys(s.playing)).toEqual(['menu']);
    s = await run(scene('wave', 'menu'), FADE_SECONDS / 2);
    expect(Object.keys(s.playing).sort()).toEqual(['menu', 'wave']);
    s = await run(scene('wave', 'menu'), 4);
    expect(Object.keys(s.playing)).toEqual(['wave']);
    const { position } = s.playing.wave!;
    await run(scene('menu', 'wave'), 4);
    await run(scene('wave', 'menu'), 1);
    expect(starts.at(-1)! - CREDITS.wave.start).toBeGreaterThanOrEqual(position);
    music.rewind();
    await run(scene('wave', 'menu'), 1);
    expect(starts.at(-1)).toBe(CREDITS.wave.start);
  });

  it('keeps no more than two tracks decoded', async () => {
    const { run } = setup();
    for (const [a, b] of [['menu', 'wave'], ['wave', 'menu'], ['menu', 'boss'], ['boss', 'menu'], ['menu', 'wave']] as const) {
      expect(Object.keys((await run(scene(a, b), 4)).decoded).sort()).toEqual([a, b].sort());
    }
    expect((await run(null, 4)).decoded).toEqual({});
  });

  it('is silent if a file is missing, and waits with the old track for a slow one', async () => {
    let arrive = () => {};
    const { run } = setup((t) => new Promise((done, fail) => {
      switch (t) {
        case 'boss': fail(new Error('gone')); break;
        case 'wave': arrive = () => done(new ArrayBuffer(8)); break;
        default: done(new ArrayBuffer(8));
      }
    }));
    await run(scene('menu', 'wave'), 3);
    expect((await run(scene('wave', 'menu'), 3)).playing).toMatchObject({ menu: { fade: 1 } });
    arrive();
    expect(Object.keys((await run(scene('wave', 'menu'), 3)).playing)).toEqual(['wave']);
    expect((await run(scene('boss', 'menu'), 3)).playing).toEqual({});
  });
});

describe('The files', () => {
  const read = (f: string) => new URL(`../../${f}`, import.meta.url);
  it('stay small, short enough for the memory, and are named in the credits', () => {
    const credits = readFileSync(read('docs/credits.md'), 'utf8');
    for (const t of TRACKS) {
      const c = CREDITS[t];
      for (const text of [c.title, c.author, c.licence, c.licenceUrl, c.url]) expect(credits, `${t} in docs/credits.md`).toContain(text);
      expect(c.length).toBeLessThanOrEqual(150);
    }
    expect(TRACKS.reduce((sum, t) => sum + statSync(read(`src/music/${t}.ogg`)).size, 0)).toBeLessThan(5e6);
  });
});
