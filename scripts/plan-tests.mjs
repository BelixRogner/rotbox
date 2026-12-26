// For .github/workflows/test.yml: which browser tests to run, and in how many parts.
// node scripts/plan-tests.mjs HEAD^1   what matters for the changes since that commit
// node scripts/plan-tests.mjs          all of them
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { affected } from '../tests/e2e/affected.mjs';

const ROOT = join(import.meta.dirname, '..');
/** All runs of this account share 20 machines, and publishing needs some of them */
const MOST = 8;
/** Every machine takes most of a minute until it starts testing */
const SPECS_EACH = 2;

const base = process.argv[2];
const specs = readdirSync(join(ROOT, 'tests/e2e')).flatMap((f) => /^(.*)\.spec\.ts$/.exec(f)?.[1] ?? []);
const files = base ? execFileSync('git', ['diff', '--name-only', '--no-renames', base, 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean) : [];
const run = base ? affected(files, specs).run : specs;
const of = Math.min(MOST, Math.ceil(run.length / SPECS_EACH));
console.error(`${base ? `${files.length} files are different.` : 'A complete run.'} Browser tests: ${run.length === specs.length ? 'all' : run.join(', ') || 'none'}`);
console.log(`of=${of}`);
console.log(`parts=${JSON.stringify(Array.from({ length: of }, (_, i) => i + 1))}`);
// No names mean all
console.log(`specs=${run.length === specs.length ? '' : run.map((s) => `/${s}.spec.ts`).join(' ')}`);
