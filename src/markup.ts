/** Small pieces of HTML and text that several menus use */
import { t } from './i18n';
import { keyLabel } from './input';
import { number, percent } from './statinfo';
import { CATEGORIES, STAT_FLAG, STAT_PERCENT, supplyAmount, weapon, type Stats, type WeaponDef, type WeaponId } from './sim/content';
import type { Player } from './sim/sim';

export const byId = (id: string) => document.getElementById(id)!;
export const roman = (n: number) => ['', 'I', 'II', 'III', 'IV', 'V'][n] ?? String(n);
// The name of a key can be a character like <
export const key = (l: string) => `<kbd>${l.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</kbd>`;
export const keys = (codes: readonly string[]) => codes.map((k) => key(keyLabel(k))).join(' ');
export const kindIcon = (id: WeaponId) => CATEGORIES[weapon(id).cat];
export const num = (v: number, digits = 1) => number(t, v, digits);
/** A change of a stat */
export const sign = (k: keyof Stats, v: number) => (STAT_FLAG.has(k) ? '' : `${v > 0 ? '+' : ''}${STAT_PERCENT.has(k) ? percent(t, v, 1) : num(v)}`);

/** A number of shots in the unit of the weapon: litres always with one decimal */
export const supply = (d: WeaponDef, shots: number) => supplyAmount(d, shots).toLocaleString(t.locale, { minimumFractionDigits: d.litres ? 1 : 0, maximumFractionDigits: 1 });
export const fullSupply = (d: WeaponDef) => num(supplyAmount(d, d.capacity!));

export const name = (p: Player): string => (p.cpu ? `${t.hud.player(p.id + 1)} (${t.hud.bot})` : t.hud.player(p.id + 1));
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
