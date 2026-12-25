import { beforeAll, describe, expect, it, vi } from 'vitest';
import { de } from '../../src/i18n/de';
import { en } from '../../src/i18n/en';
import {
  ABILITIES, CHARACTERS, ITEMS, MAX_WEAPON_TIER, ROLL, WEAPONS, ZOMBIES, abilityCooldown, abilityPower, grenadeRadius, weapon, weaponAt,
  type AbilityId, type CharacterId, type ItemId, type WeaponId,
} from '../../src/sim/content';
import { openLab } from '../../src/sim/lab';
import { BTN_PRIMARY, Sim, TICK } from '../../src/sim/sim';

// The catalogue is part of the interface. Nothing of the browser is needed to build its rows, only to load the modules.
vi.mock('../../src/render/renderer', () => ({ PLAYER_CSS: [] }));
vi.stubGlobal('location', { search: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('document', { documentElement: {}, querySelectorAll: () => [] });

let catalogue: typeof import('../../src/catalogue'), setLang: typeof import('../../src/i18n').setLang, icon: typeof import('../../src/icons').icon;
beforeAll(async () => {
  catalogue = await import('../../src/catalogue');
  ({ setLang } = await import('../../src/i18n'));
  ({ icon } = await import('../../src/icons'));
});

describe('Catalogue', () => {
  for (const [lang, t] of [['en', en], ['de', de]] as const) {
    it(`shows everything there is with icon, name and description (${lang})`, () => {
      setLang(lang);
      const all = catalogue.sections(), html = (kind: string, id: string) => {
        const found = all.flatMap((s) => s.entries).filter((e) => e.kind === kind && e.id === id);
        expect(found, `${kind} ${id}`).toHaveLength(1);
        return found[0]!.html;
      };
      const check = (row: string, ...parts: (string | undefined)[]) => {
        for (const p of parts) { expect(p).toBeTruthy(); expect(row).toContain(p); }
        expect(row).not.toMatch(/undefined|NaN|Infinity|null/);
      };
      for (const id of Object.keys(CHARACTERS) as CharacterId[]) check(html('character', id), icon('character', id), t.characters[id].name, t.characters[id].desc, ...t.characters[id].plus, ...t.characters[id].minus);
      for (const id of Object.keys(WEAPONS) as WeaponId[]) check(html('weapon', id), icon('weapon', id), t.weapons[id].name, t.weapons[id].desc, t.rarity[WEAPONS[id].rarity], `${WEAPONS[id].price} 🪙`);
      for (const id of Object.keys(ABILITIES) as AbilityId[]) check(html('ability', id), icon('ability', id), t.abilities[id].name, t.abilities[id].desc, t.rarity[ABILITIES[id].rarity], `${ABILITIES[id].price} 🪙`);
      for (const id of Object.keys(ITEMS) as ItemId[]) check(html('item', id), icon('item', id), t.items[id], t.itemDescs[id], t.rarity[ITEMS[id].rarity], `${ITEMS[id].price} 🪙`);
      ZOMBIES.forEach((_, i) => check(html('enemy', String(i)), icon('enemy', i), t.enemies[i], t.enemyDescs[i]));
      const total = [CHARACTERS, WEAPONS, ABILITIES, ITEMS, ZOMBIES].reduce((n, o) => n + Object.keys(o).length, 0);
      expect(all.flatMap((s) => s.entries)).toHaveLength(total);
      expect(all.map((s) => s.id)).toEqual(['characters', 'weapons', 'abilities', 'items', 'enemies']);
    });
  }

  it('has a picture of its own for every enemy', () => {
    const all = ZOMBIES.map((_, i) => icon('enemy', i));
    expect(new Set([...all, icon('enemy', -1)]).size).toBe(ZOMBIES.length + 1);
  });
});

describe('Values of the catalogue', () => {
  it('match what the abilities do', () => {
    const at = catalogue.abilityEffect;
    for (const tier of [1, 2, 3]) {
      const pow = abilityPower(tier);
      expect(at('grenade', tier).radius).toBeCloseTo(grenadeRadius(pow));
      expect(at('roll', tier).invulnerable).toBeCloseTo(ROLL.invuln + ROLL.invulnPerTier * (tier - 1));
      expect(at('turret', tier).damage / at('turret', 1).damage).toBeCloseTo(pow);
      expect(at('grenade', tier).damage / at('grenade', 1).damage).toBeCloseTo(pow);
      expect(at('mine', tier)).toEqual(at('mine', 1)); // only recharges faster
      expect(abilityCooldown('mine', tier, 0)).toBeLessThanOrEqual(ABILITIES.mine.cooldown);
    }
    expect(at('dash', 3).distance).toBeGreaterThan(at('dash', 1).distance);
    expect(at('roll', 3).distance).toBeGreaterThan(at('roll', 1).distance);
    // The numbers in the descriptions
    expect(en.abilities.rage.desc).toContain(`${Math.round(at('rage', 1).seconds)} seconds`);
    expect(en.abilities.turret.desc).toContain(`${Math.round(at('turret', 1).seconds)} seconds`);
    expect(at('rage', 1).speed).toBeGreaterThan(0);
    expect(at('rage', 1).attackSpeed).toBeGreaterThan(0);
    expect(at('shockwave', 1).stun).toBeGreaterThan(0);
  });

  it('match the damage per second of real shooting, with and without reloading', () => {
    for (const id of Object.keys(WEAPONS) as WeaponId[]) for (const tier of [1, MAX_WEAPON_TIER]) {
      const d = weapon(id), s = new Sim(1, 1), p = s.players[0]!;
      openLab(s);
      Object.assign(p, { weapons: [{ id, tier }, { id: 'machete', tier: 1 }] });
      s.fillWeapons(p);
      // Six times until it is empty, each time followed by the reload
      const shots = (d.capacity ?? 20) * 6;
      let fired = 0, first = 0, end = 0;
      for (let n = 0; !end && n < 60 * 300; n++) {
        s.events = [];
        s.step([{ mx: 0, my: 0, buttons: n ? BTN_PRIMARY : 0 }]);
        if (!s.events.some((e) => e.t === 'shot' || e.t === 'swing')) continue;
        if (!fired++) first = s.time;
        if (fired === shots + 1) end = s.time;
      }
      const damage = catalogue.weaponDps(id, tier) * weaponAt(id, tier).cooldown, real = (damage * shots) / (end - first);
      const shown = catalogue.weaponDps(id, tier, true);
      expect(Math.abs(real / shown - 1), `${id} ${tier}: ${real} instead of ${shown}`).toBeLessThan(0.03);
    }
  });

  it('match how far shots fly', () => {
    for (const id of Object.keys(WEAPONS) as WeaponId[]) {
      const d = weapon(id);
      if (d.kind !== 'ranged' || d.flame) continue;
      expect(Math.abs(catalogue.shotRange(id) - d.speed! * d.life!), id).toBeLessThan(d.speed! * TICK * 2 + 22);
    }
    expect(catalogue.shotRange('flamer')).toBeLessThan(weapon('flamer').speed! * weapon('flamer').life!); // slows down
  });
});
