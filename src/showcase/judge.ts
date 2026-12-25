/** The owner's verdicts from the showcase and the sound lab: thumbs and a short note per thing, kept in the browser. No DOM in here. */

export interface Judgement {
  /** 1 = thumbs up, -1 = thumbs down, 0 = none */
  vote: -1 | 0 | 1;
  note: string;
}
/** By "kind:id". The kinds are those of whoever keeps them: Kind in catalog.ts, Judged in soundlab.ts */
export type Judgements = Partial<Record<string, Judgement>>;

export const NOTE_LENGTH = 300;
export const judgeKey = (kind: string, id: string) => `${kind}:${id}`;

/** Reads saved judgements. Whatever is damaged is left out. */
export function readJudgements(saved: string | null): Judgements {
  let data: unknown;
  try { data = JSON.parse(saved ?? 'null'); } catch { return {}; }
  if (!data || typeof data !== 'object') return {};
  const out: Judgements = {};
  for (const [key, v] of Object.entries(data as Record<string, Partial<Judgement> | null>)) {
    const vote = v?.vote === 1 || v?.vote === -1 ? v.vote : 0, note = typeof v?.note === 'string' ? v.note.slice(0, NOTE_LENGTH) : '';
    if (vote || note) out[key] = { vote, note };
  }
  return out;
}

function keep(all: Judgements, key: string, next: Judgement): Judgements {
  const out = { ...all, [key]: next };
  if (!next.vote && !next.note) delete out[key];
  return out;
}
const of = (all: Judgements, key: string): Judgement => all[key] ?? { vote: 0, note: '' };
/** The same thumb again takes it back */
export const vote = (all: Judgements, key: string, v: 1 | -1): Judgements => keep(all, key, { ...of(all, key), vote: of(all, key).vote === v ? 0 : v });
export const write = (all: Judgements, key: string, note: string): Judgements => keep(all, key, { ...of(all, key), note: note.slice(0, NOTE_LENGTH) });

/** One line per judged thing, plus for thumbs up and minus for thumbs down, grouped by kind, ready to paste into a message */
export function report<K extends string>(all: Judgements, heading: string, kinds: Readonly<Record<K, string>>, label: (kind: K, id: string) => string): string {
  const lines = [heading];
  for (const kind of Object.keys(kinds) as K[]) {
    const found = Object.entries(all).filter(([key]) => key.startsWith(`${kind}:`));
    if (!found.length) continue;
    lines.push('', `${kinds[kind]}:`);
    for (const [key, j] of found) {
      const id = key.slice(kind.length + 1), mark = j!.vote > 0 ? '+' : j!.vote < 0 ? '−' : '·';
      lines.push(`${mark} ${label(kind, id)} [${id}]${j!.note ? `: ${j!.note.replace(/\s+/g, ' ').trim()}` : ''}`);
    }
  }
  return lines.join('\n');
}
