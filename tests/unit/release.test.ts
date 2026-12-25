import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { expect, it } from 'vitest';
// @ts-expect-error a plain script, node runs it as it is
import { nextVersion } from '../../scripts/next-version.mjs';

const next = nextVersion as (tags: [string, string][], commit: string, step: string) => string;

it('the number of a release follows the highest one so far', () => {
  const tags: [string, string][] = [['v0.9.0', 'a'], ['v0.10.1', 'b'], ['v0.10.0', 'c'], ['nightly', 'd'], ['v1.0.0-beta', 'e']];
  expect(next([], 'x', 'minor')).toBe('v0.1.0');
  expect(next([['nightly', 'd']], 'x', 'major')).toBe('v0.1.0');
  expect(next(tags, 'x', 'minor')).toBe('v0.11.0');
  expect(next(tags, 'x', 'patch')).toBe('v0.10.2');
  expect(next(tags, 'x', 'major')).toBe('v1.0.0');
  expect(() => next(tags, 'x', 'huge')).toThrow();
});

it('a released commit keeps its number, so that an older version can come back', () => {
  expect(next([['v0.1.0', 'a'], ['v0.2.0', 'b']], 'a', 'minor')).toBe('v0.1.0');
});

it('a complete run has all browser tests in eight parts', () => {
  const said = execFileSync('node', [join(import.meta.dirname, '../../scripts/plan-tests.mjs')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  expect(said).toBe('of=8\nparts=[1,2,3,4,5,6,7,8]\nspecs=\n');
});
