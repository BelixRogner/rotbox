import { beforeAll, describe, expect, it, vi } from 'vitest';
import { de } from '../../src/i18n/de';
import { en } from '../../src/i18n/en';
import { ABILITIES, ARENA, AMBUSH_SECONDS, BASE_STATS, CHARACTERS, DUEL, ITEMS, PASSIVES, WEAPONS, arenaShare, heated, type ItemId, type Stats, type WeaponId } from '../../src/sim/content';

vi.stubGlobal('location', { search: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('document', { documentElement: {}, querySelectorAll: () => [] });

let info: typeof import('../../src/info'), words: typeof import('../../src/words').words, setLang: typeof import('../../src/i18n').setLang;
beforeAll(async () => {
  info = await import('../../src/info');
  ({ words } = await import('../../src/words'));
  ({ setLang } = await import('../../src/i18n'));
});
const ref = (...a: Parameters<typeof info.about>) => /"(.*)"/.exec(info.about(...a))![1]!;
const KINDS = { weapon: WEAPONS, ability: ABILITIES, character: CHARACTERS, passive: PASSIVES, item: ITEMS, stat: BASE_STATS } as const;
const FOREIGN = { en: /zombie|bloater|\bwaves?\b|friend|walker|\bbites?\b|first aid kit/i, de: /zombie|platzer|welle\b|wellen|freund|schlurfer|\bbeißt|verbandsk/i } as const;

describe('Words of the arena', () => {
  for (const [lang, t] of [['en', en], ['de', de]] as const) it(`never speak of zombies, waves or friends (${lang})`, () => {
    setLang(lang);
    const items = Object.fromEntries((Object.keys(ITEMS) as ItemId[]).map((id) => [id, 1]));
    for (const char of Object.keys(CHARACTERS) as (keyof typeof CHARACTERS)[]) {
      const gear = info.starter(char), stats = Object.fromEntries(Object.entries(gear.stats).map(([k, v]) => [k, v || 3])) as unknown as Stats;
      const owner = { gear: { ...gear, stats, items }, wave: 2, through: arenaShare(char, 2, 2) };
      for (const [kind, ids] of Object.entries(KINDS)) for (const id of Object.keys(ids)) {
        if (kind === 'item' && ARENA.without.includes(id)) continue;
        // The names of things stay the same everywhere
        const html = info.describe(ref(kind as keyof typeof KINDS, id, 0), () => owner).replaceAll(t.abilities.bloodnova.name, '').replaceAll(t.abilities.shockwave.name, '');
        expect(html, `${kind} ${id}`).not.toMatch(FOREIGN[lang]);
        expect(html, `${kind} ${id}`).not.toMatch(/undefined|NaN/);
      }
    }
    expect(words(false)).toBe(t);
    expect(words(true).weapons.pistol).toEqual(t.weapons.pistol);
  });

  it('are true for the tools as well, in every value of them', async () => {
    setLang('en');
    const { weaponValues } = await import('../../src/values'), value = (label: string, through?: number) => weaponValues('trap', BASE_STATS, through).find((v) => v.label === label)!.at(4);
    const { dps, slow } = en.catalogue.values;
    expect(Number(value(dps, 0.5))).toBeCloseTo(Number(value(dps)) / 2, -1);
    expect(parseFloat(value(slow, 0.5))).toBeCloseTo(parseFloat(value(slow)) * DUEL.slow, 0);
    for (const id of (Object.keys(WEAPONS) as WeaponId[]).filter((w) => WEAPONS[w].kind === 'tool')) {
      expect(words(true).weapons[id].desc, id).not.toMatch(FOREIGN.en);
      expect(weaponValues(id, BASE_STATS, 0.5).map((v) => `${v.label} ${v.at(1)}`).join(), id).not.toMatch(FOREIGN.en);
    }
  });

  it('name the numbers that count there', () => {
    const { passives } = en.arena.words;
    expect(passives.overcharge!.desc).toContain(`${PASSIVES.overcharge.mods.recharge! * ARENA.prey}%`);
    expect(passives.ambusher!.desc).toContain(`${DUEL.stab} times`);
    expect(passives.ambusher!.desc).toContain(`${AMBUSH_SECONDS} seconds`);
  });

  it('explain what armour does against fire', () => {
    setLang('en');
    const gear = info.starter('knight'), html = info.describe(ref('stat', 'armor', 0), () => ({ gear, wave: 1, through: 1 }));
    expect(html).toContain(`fire does ${Math.round((heated(gear.stats.armor) - 1) * 100)}% more`);
    expect(info.describe(ref('stat', 'armor', 0), () => ({ gear, wave: 1 }))).not.toContain('fire');
  });

  it('come with the values that are true there', () => {
    const say = (id: string, through?: number) => info.describe(ref(id in ABILITIES ? 'ability' : 'weapon', id, 0, 4), () => ({ gear: info.starter('medic'), wave: 1, through }));
    expect(say('defib')).toContain(en.catalogue.values.revive);
    expect(say('defib', 1)).not.toContain(en.catalogue.values.revive);
    expect(say('defib')).toContain('1 s');
    expect(say('defib', 1)).toContain(`${ARENA.shock * DUEL.stun} s`);
    expect(say('adrenaline')).toContain('15%');
    expect(say('adrenaline')).toContain(en.catalogue.values.radius);
    expect(say('adrenaline', 1)).toContain(`${ARENA.lifeline.health * 100}%`);
    expect(say('adrenaline', 1)).not.toContain(en.catalogue.values.radius);
    expect(say('raise', 1)).not.toContain(en.catalogue.values.window);
    expect(say('grenade', 0.5)).not.toBe(say('grenade'));
  });
});

describe('Names of levels', () => {
  for (const [lang, t] of [['en', en], ['de', de]] as const) it(`a thing is called the same at every level, its form is only an addition (${lang})`, async () => {
    setLang(lang);
    const { formName, fullName, levelName, nameOf } = await import('../../src/levelwords');
    expect([nameOf('pistol'), levelName('pistol', 4), formName('pistol', 1)]).toEqual([t.weapons.pistol.name, `${t.weapons.pistol.name} IV`, '']);
    expect(fullName('pistol', 4)).toBe(`${t.weapons.pistol.name} IV · ${t.levels.pistol![3].name}`);
    expect(fullName('pistol', 1)).toBe(`${t.weapons.pistol.name} I`);
    const html = info.describe(info.about('weapon', 'pistol', undefined, 4).match(/"(.*)"/)![1]!, () => null);
    expect(html.indexOf(t.weapons.pistol.name)).toBeGreaterThan(-1);
    expect(html.indexOf(t.weapons.pistol.name)).toBeLessThan(html.indexOf(t.levels.pistol![3].name!));
  });
});
