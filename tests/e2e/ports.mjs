import { createHash } from 'node:crypto';
import { join } from 'node:path';

export const ROOT = join(import.meta.dirname, '../..');
/** So many browser runs at once on this machine, whatever checkout they come from. They are ports that nobody else uses. */
export const SLOTS = [19_501, 19_502];
/** Three ports that belong to this folder, below those that the system gives away by itself */
const first = 20_000 + (createHash('sha256').update(ROOT).digest().readUInt32BE() % 4000) * 3;
export const ports = { lock: first, web: first + 1, game: first + 2 };
