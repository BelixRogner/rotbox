import { describe, expect, it } from 'vitest';
import { de } from '../../src/i18n/de';
import { en } from '../../src/i18n/en';

/** Lists every text as "path: type", functions are called to find empty results. */
function flat(o: object, path = ''): string[] {
  return Object.entries(o).flatMap(([k, v]) => {
    const p = path ? `${path}.${k}` : k;
    if (typeof v === 'object' && v) return flat(v as object, p);
    const text = typeof v === 'function' ? String((v as (...a: unknown[]) => string)(2, 'x', 'y')) : String(v);
    expect(text.trim(), p).not.toBe('');
    return [`${p}: ${typeof v}`];
  });
}

describe('Languages', () => {
  it('have the same texts and none is empty', () => {
    expect(flat(de)).toEqual(flat(en));
  });
  it('describe every passive in one short sentence for the cards', () => {
    for (const t of [en, de]) for (const [id, { short }] of Object.entries(t.passives)) {
      expect(short.length, `${t.languageName} ${id}: ${short}`).toBeLessThanOrEqual(60);
      expect(short, id).toMatch(/^[^.!?]+\.$/);
    }
  });
});
