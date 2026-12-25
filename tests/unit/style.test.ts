import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '../..');
const files = (dir: string): string[] => readdirSync(join(ROOT, dir), { recursive: true, encoding: 'utf8' }).map((f) => join(dir, f));
const CODE = [...['src', 'server', 'tests', 'tools'].flatMap(files), 'index.html', ...readdirSync(ROOT)].filter((f) => /\.(ts|js|mjs|html)$/.test(f));

/** Also with a line break or a comment between the two words. A comment that ends with "else" is none. */
const CHAIN = /(?<!(?:^|\s)\/\/.*)\belse(?:\s|\/\/.*|\/\*[\s\S]*?\*\/)+if\b/gm;
const chains = (text: string) => [...text.matchAll(CHAIN)].map((m) => text.slice(0, m.index).split('\n').length);

describe('The code', () => {
  it('has no else-if chains', () => {
    const found = [...new Set(CODE)].flatMap((f) => chains(readFileSync(join(ROOT, f), 'utf8')).map((line) => `${f}:${line}`));
    expect(found, 'Use switch, a table or a small function with early returns, see AGENTS.md').toEqual([]);
  });

  it('is searched for them in every form', () => {
    for (const between of [' ', '\n  ', ' /* why */ ', ' // why\n']) expect(chains(`a();\nelse${between}if (b) c();`), between).toEqual([2]);
    expect(chains('if (a) b(); else c(); if (d) e(); // somewhere else means something else\nif (f) g();')).toEqual([]);
  });
});
