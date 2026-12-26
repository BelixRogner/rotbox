// For .github/workflows/release.yml: the number of a release. Reads "<tag> <commit>" lines from the tags of the repository.
// node scripts/next-version.mjs <commit> minor|patch|major < tags
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const FIRST = 'v0.1.0';
const STEPS = { major: ([a]) => [a + 1, 0, 0], minor: ([a, b]) => [a, b + 1, 0], patch: ([a, b, c]) => [a, b, c + 1] };

/** tags: [name, commit][]. A commit that has been released keeps its number, so that an older version can come back. */
export function nextVersion(tags, commit, step) {
  const known = tags.flatMap(([name, sha]) => { const m = /^v(\d+)\.(\d+)\.(\d+)$/.exec(name); return m ? [{ name, sha, n: m.slice(1).map(Number) }] : []; });
  known.sort((a, b) => b.n[0] - a.n[0] || b.n[1] - a.n[1] || b.n[2] - a.n[2]);
  const own = known.find((k) => k.sha === commit);
  if (own) return own.name;
  if (!known.length) return FIRST;
  if (!STEPS[step]) throw new Error(`Unknown step: ${step}`);
  return `v${STEPS[step](known[0].n).join('.')}`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const tags = readFileSync(0, 'utf8').split('\n').filter(Boolean).map((l) => l.split(' '));
  console.log(nextVersion(tags, process.argv[2], process.argv[3]));
}
