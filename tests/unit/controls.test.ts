import { describe, expect, it } from 'vitest';
import { DEFAULTS, LAYOUT_IDS, actionsOf, allowed, menuKeys, readLayouts, rebind } from '../../src/controls';

describe('Changing keys', () => {
  it('replaces all keys of the action and leaves the others alone', () => {
    const l = rebind(DEFAULTS.kb1, 'primary', 'KeyF');
    expect(l).toEqual({ ...DEFAULTS.kb1, primary: ['KeyF'] });
    expect(DEFAULTS.kb1.primary).toEqual(['Space', 'KeyJ']);
  });

  it('swaps with an action that would be left without a key', () => {
    const l = rebind(DEFAULTS.kb1, 'reload', 'KeyW');
    expect([l.reload, l.up]).toEqual([['KeyW'], ['KeyR']]);
    // Q goes, L stays
    const m = rebind(DEFAULTS.kb1, 'reload', 'KeyQ');
    expect([m.reload, m.ability1]).toEqual([['KeyQ'], ['KeyL']]);
  });

  it('never leaves an action without a key or a key with two actions', () => {
    for (const id of LAYOUT_IDS) {
      let l = DEFAULTS[id];
      const all = Object.values(DEFAULTS[id]).flat();
      for (let i = 0; i < 300; i++) l = rebind(l, actionsOf(l)[(i * 7) % actionsOf(l).length]!, all[(i * 5) % all.length]!);
      const keys = Object.values(l).flat();
      expect(actionsOf(l).every((a) => l[a]!.length > 0)).toBe(true);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('refuses keys that menus, browser or another device need', () => {
    for (const k of ['Escape', 'Enter', 'NumpadEnter', 'F5', 'ControlLeft', 'AltRight', 'MetaRight', '', 'MouseLeft', '<b>']) expect(allowed('kb1', k), k).toBe(false);
    for (const k of ['KeyF', 'ShiftLeft', 'AltLeft', 'Numpad4', 'ArrowUp', 'Comma', 'Tab']) expect(allowed('kb1', k), k).toBe(true);
    expect([allowed('kbm', 'MouseMiddle'), allowed('pad', 'LB'), allowed('pad', 'Start'), allowed('pad', 'KeyA')]).toEqual([true, true, false, false]);
  });
});

describe('Keys in menus', () => {
  it('keep working after a change, and the new one works, too', () => {
    expect(menuKeys('kb1', rebind(DEFAULTS.kb1, 'primary', 'KeyF'), 'primary')).toEqual(['KeyF', 'Space', 'KeyJ']);
    expect(menuKeys('kbm', DEFAULTS.kbm, 'primary')).toEqual(['Space', 'KeyJ']);
  });

  it('never mean two things at once', () => {
    const l = rebind(DEFAULTS.kb1, 'primary', 'KeyW');
    expect(menuKeys('kb1', l, 'primary')).toEqual(['Space', 'KeyJ']);
    expect(menuKeys('kb1', rebind(DEFAULTS.kb1, 'primary', 'ArrowUp'), 'primary')).not.toContain('ArrowUp');
    // The key that turns the pages of the shop
    expect(menuKeys('kb1', rebind(DEFAULTS.kb1, 'primary', 'Tab'), 'primary')).toEqual(['Space', 'KeyJ']);
    expect(menuKeys('kb2', rebind(DEFAULTS.kb2, 'ability1', 'NumpadAdd'), 'ability1')).toEqual(['Numpad3']);
  });
});

describe('Saved keys', () => {
  it('come back as they were', () => {
    const mine = { ...DEFAULTS, pad: rebind(DEFAULTS.pad, 'reload', 'LB') };
    expect(readLayouts(JSON.stringify(mine))).toEqual(mine);
  });

  it('from before left Alt was a usual key get it, own changes stay', () => {
    const old = (secondary: string[]) => readLayouts(JSON.stringify({ kb1: { ...DEFAULTS.kb1, secondary } })).kb1.secondary;
    expect(old(['KeyV', 'KeyK'])).toEqual(['AltLeft', 'KeyV', 'KeyK']);
    expect(old(['KeyC'])).toEqual(['KeyC']);
  });

  it('fall back to the defaults when damaged, without touching the other layouts', () => {
    for (const s of [null, '', '{', '5', '[]', '{"kb1":null}']) expect(readLayouts(s)).toEqual(DEFAULTS);
    const good = rebind(DEFAULTS.kb2, 'primary', 'Period');
    for (const primary of [[], ['Escape'], ['KeyW'], [7], 'Space', undefined])
      expect(readLayouts(JSON.stringify({ kb2: good, kb1: { ...DEFAULTS.kb1, primary } }))).toEqual({ ...DEFAULTS, kb2: good });
  });
});
