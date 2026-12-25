/** Small pieces of HTML and text that several menus use */
import { t } from './i18n';
import { keyLabel } from './input';
import { number, statValue } from './statinfo';
import { FEEDS, STAT_FLAG, supplyAmount, type Stats, type WeaponDef } from './sim/content';
import type { Player } from './sim/sim';

export const byId = (id: string) => document.getElementById(id)!;
export const roman = (n: number) => ['', 'I', 'II', 'III', 'IV', 'V'][n] ?? String(n);
/** Names are typed by other people, they must never become HTML. The name of a key can be a character like <, too. */
export const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const key = (l: string) => `<kbd>${escape(l)}</kbd>`;
export const keys = (codes: readonly string[]) => codes.map((k) => key(keyLabel(k))).join(' ');
export const num = (v: number, digits = 1) => number(t, v, digits);
/** A change of a stat */
export const sign = (k: keyof Stats, v: number) => (STAT_FLAG.has(k) ? '' : `${v > 0 ? '+' : ''}${statValue(t, k, v)}`);

/** A number of shots in the unit of the weapon: litres always with one decimal */
export const supply = (d: WeaponDef, shots: number) => supplyAmount(d, shots).toLocaleString(t.locale, { minimumFractionDigits: d.litres ? 1 : 0, maximumFractionDigits: 1 });
export const fullSupply = (d: WeaponDef) => num(supplyAmount(d, d.capacity!));
/** What a gun is fed with and how long it takes to reload */
export const feedText = (d: WeaponDef) => (d.feed ? `${FEEDS[d.feed].icon}&nbsp;${t.feeds[d.feed].amount(fullSupply(d))}, ${(FEEDS[d.feed].single ? t.shop.perRound : t.shop.reloadTime)(num(d.reload!, 2))}` : '');
/** Changes of the stats, good ones green and bad ones red */
export const modifiers = (mods: Partial<Stats>) => (Object.entries(mods) as [keyof Stats, number][]).map(([k, v]) => `<span class="${v < 0 ? 'neg' : 'pos'}">${`${sign(k, v)} ${t.stats[k]}`.trim()}</span>`);

/** of: the chosen name of a player as plain text, empty if there is none. Set by main.ts, which knows who plays. */
export const names: { of: (pid: number) => string } = { of: () => '' };
/** What a player is called, as HTML */
export const playerName = (pid: number, short = false): string => escape(names.of(pid)) || (short ? t.hud.short(pid + 1) : t.hud.player(pid + 1));
/** The same, computer players are marked */
export const name = (p: Player): string => (p.cpu ? `${playerName(p.id)} (${t.hud.bot})` : playerName(p.id));
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
export function text(e: HTMLElement, s: string): void {
  if (e.textContent !== s) e.textContent = s;
}
/** Replaces the content only when it is different */
export function fill(e: HTMLElement, html: string): void {
  if (e.dataset.html === html) return;
  e.dataset.html = html;
  e.innerHTML = html;
}
