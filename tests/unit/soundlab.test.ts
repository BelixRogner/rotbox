import { beforeAll, describe, expect, it, vi } from 'vitest';
import { FIGHTS, FIGHT_SECONDS, Fight } from '../../src/soundlabfight';
import { judgeKey, readJudgements, report, vote, write } from '../../src/showcase/judge';
import { TICK } from '../../src/sim/sim';

vi.mock('../../src/render/renderer', () => ({ PLAYER_CSS: [], rand: () => 0 }));
vi.stubGlobal('location', { search: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('document', { documentElement: {}, querySelectorAll: () => [] });

let lab: typeof import('../../src/soundlablist'), voices: typeof import('../../src/voices'), i18n: typeof import('../../src/i18n'), labelOf: typeof import('../../src/soundlab').labelOf;
beforeAll(async () => {
  [lab, voices, i18n, { labelOf }] = await Promise.all([import('../../src/soundlablist'), import('../../src/voices'), import('../../src/i18n'), import('../../src/soundlab')]);
});

describe('The list of the sound lab', () => {
  it('has every effect of the game', () => {
    const heard = new Set(lab.samples().flatMap(lab.effectsOf)), missing = voices.EFFECTS.filter((e) => !heard.has(e));
    expect(missing.map((e) => `${e.level}, ${e.len} s: ${String(e.paint).slice(0, 120)}`), 'Give the event an example in src/soundlablist.ts').toEqual([]);
  });

  it('has nothing twice, and everything makes a sound', () => {
    const all = lab.samples(), ids = all.map((s) => judgeKey(s.group, s.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of all) {
      expect(lab.effectsOf(s).length, s.id).toBeGreaterThan(0);
      expect(s.every, s.id).toBeGreaterThan(30);
      expect(s.every, s.id).toBeLessThan(6000);
      expect(s.icon, s.id).toContain('class="icon');
    }
    // The same headline stands there once
    const heads = all.map((s) => `${s.group} ${s.head?.() ?? ''}`).filter((h, i, list) => h !== list[i - 1]);
    expect(new Set(heads).size).toBe(heads.length);
    expect(new Set(all.map((s) => s.group))).toEqual(new Set(lab.GROUPS));
  });

  it('calls everything by a name of its own, in every language', () => {
    for (const lang of Object.keys(i18n.LANGUAGES) as (keyof typeof i18n.LANGUAGES)[]) {
      i18n.setLang(lang);
      const names = lab.samples().map((s) => `${s.group}: ${labelOf(s.group, s.id)}`);
      for (const n of names) expect(n, lang).toMatch(/: \S/);
      expect(names.filter((n) => /undefined/.test(n)), lang).toEqual([]);
      expect(names.filter((n, i) => names.indexOf(n) !== i), lang).toEqual([]);
    }
    i18n.setLang('en');
  });

  it('repeats a weapon as fast as it shoots, a bow with the time to draw it', () => {
    const every = (id: string) => lab.samples().find((s) => s.id === id)!.every;
    expect(every('shot:minigun')).toBeCloseTo(45);
    expect(every('shot:bow')).toBeCloseTo(900);
  });
});

describe('The fight', () => {
  const heard = (id: (typeof FIGHTS)[number], seconds: number) => {
    const f = new Fight(id), kinds: string[] = [];
    for (let i = 0; i < seconds / TICK; i++) kinds.push(...f.step(TICK * 1.0001).map((e) => e.t));
    return { f, kinds };
  };
  it('is the same every time, and has what a fight sounds like', () => {
    const one = heard('wave', 15), two = heard('wave', 15);
    expect(one.kinds).toEqual(two.kinds);
    for (const kind of ['wave', 'shot', 'hit', 'kill', 'swing', 'coin', 'reload', 'ability']) expect(one.kinds, kind).toContain(kind);
    expect(one.kinds.filter((t) => t === 'wave')).toHaveLength(1);
    expect(one.f.intensity).toBeGreaterThan(0.4);
  });
  it('starts over, and the boss comes in the other one', () => {
    const { f, kinds } = heard('boss', FIGHT_SECONDS + 3);
    expect(kinds.filter((t) => t === 'wave')).toHaveLength(2);
    expect(kinds).toContain('windup');
    expect(kinds).not.toContain('down');
    expect(f.sim.time).toBeLessThan(FIGHT_SECONDS);
  });
});

describe('The report of the sound lab', () => {
  it('names tracks and effects, and keeps what is called differently today', () => {
    let all = write(vote({}, judgeKey('music', 'wave'), 1), judgeKey('music', 'wave'), 'stays');
    all = vote(all, judgeKey('weapon', 'shot:pistol'), -1);
    all = vote(all, judgeKey('weapon', 'shot:gone'), 1);
    expect(readJudgements(JSON.stringify(all))).toEqual(all);
    const { sections } = i18n.t.soundlab;
    expect(report(all, i18n.t.soundlab.heading(60, 80), sections, labelOf)).toBe(
      'Rotbox sound verdicts (music 60 %, effects 80 %)\n\nMusic:\n+ Cephalopod [wave]: stays\n\nWeapons:\n− Pistol, Shot [shot:pistol]\n+ shot:gone [shot:gone]');
  });
});
