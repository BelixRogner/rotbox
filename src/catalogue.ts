/**
 * The catalogue: every character, weapon, ability, item and enemy in one long list with icon, texts and values.
 * It is built from content.ts, so anything new shows up by itself.
 */
import './catalogue.css';
import { t } from './i18n';
import { icon, type IconKind } from './icons';
import type { MenuInput } from './input';
import {
  ABILITIES, BASE_STATS, CHARACTERS, FEEDS, ITEMS, MAX_ABILITY_TIER, MAX_WEAPON_TIER, WEAPONS, ZOMBIES, Z_BOSS, Z_WALKER,
  abilityCooldown, isBossWave, throwDistance, weapon, weaponAt, weaponTierFactor,
  type AbilityId, type CharacterId, type ItemId, type Rarity, type WeaponDef, type WeaponId, type ZombieDef,
} from './sim/content';
import { openLab } from './sim/lab';
import { WORLD_H } from './sim/map';
import { BTN_ABILITY1, BTN_PRIMARY, PLAYER_RADIUS, Sim, TICK, type GameEvent, type Player } from './sim/sim';
import { feedText, modifiers, num, roman } from './ui';

// ── Measuring ──────────────────────────────────────────────────────
// How far a dash goes or how hard a turret hits is part of the simulation and not written down in content.ts.
// So the catalogue tries things out in an empty lab of its own and can never claim anything else than what happens.

interface Arena { sim: Sim; p: Player; step: (buttons?: number, walk?: number) => GameEvent[] }

function arena(): Arena {
  const sim = new Sim(1, 1), p = sim.players[0]!;
  openLab(sim);
  sim.map.solid.fill(0);
  sim.lab!.frozen = sim.god = true;
  // Always the average roll of the dice: no critical hits, no spread
  sim.rng.next = () => 0.5;
  Object.assign(p, { x: 100, y: WORLD_H / 2, face: 0 });
  const step = (buttons = 0, walk = 0) => {
    sim.events = [];
    sim.step([{ mx: walk, my: 0, buttons }]);
    return sim.events;
  };
  step(); // buttons count as held at first
  return { sim, p, step };
}

/** What an ability does at a tier. Everything it has nothing to do with is 0. */
export interface Effect { distance: number; invulnerable: number; damage: number; radius: number; stun: number; seconds: number; dps: number; speed: number; attackSpeed: number }

function tryAbility(id: AbilityId, tier: number): Effect {
  const { sim, p, step } = arena();
  p.abilities[0] = { id, tier };
  const walk = () => { p.using = 0; step(0, 1); return p.x - p.px; };
  const attack = () => { p.weaponCd[0] = 0; step(BTN_PRIMARY); sim.bn = 0; return p.weaponCd[0] + TICK; };
  const pace = walk(), pause = attack();
  // A dense row of zombies that starts right at the player, so that everything hits something
  p.x = 100;
  for (let d = 0; d <= 400; d++) sim.spawnZombie(Z_WALKER, p.x + d, p.y, 0);
  sim.zhp.fill(1e9);

  const events = [...step(BTN_ABILITY1)], invulnerable = Math.max(0, p.invuln), stun = sim.zstun[0]!;
  const lasts = p.rage > 0 ? p.rage : sim.turrets.length ? sim.turrets[0]!.life + TICK : 0;
  events.push(...step()); // a grenade is thrown when the key is released
  for (const g of sim.grenades) g.vx = g.vy = 0;
  for (const b of sim.barrels) b.hp = 0;
  if (sim.turrets.length) sim.zn = 1; // one target is enough and takes a lot less time
  const speed = p.rage > 0 ? walk() / pace - 1 : 0, attackSpeed = p.rage > 0 ? pause / attack() - 1 : 0;
  const busy = () => p.dash > 0 || p.roll > 0 || sim.turrets.length || sim.grenades.length || sim.barrels.length || sim.fuses.length;
  for (let n = 0; busy() && n < 60 / TICK; n++) events.push(...step());
  let damage = 0, total = 0, reach = 0, radius = 0;
  for (const e of events) {
    if (e.t === 'explosion') radius = e.r;
    if (e.t !== 'hit') continue;
    damage = Math.max(damage, e.dmg);
    total += e.dmg;
    reach = Math.max(reach, e.x - 100 - ZOMBIES[Z_WALKER]!.radius);
  }
  // Whoever was only walking faster has not leapt anywhere, and what a turret hits is not a radius
  return { distance: speed ? 0 : p.x - 100, invulnerable, damage, radius: radius || (lasts ? 0 : reach), stun, seconds: lasts, dps: lasts ? total / lasts : 0, speed, attackSpeed };
}

/** How far a shot flies, measured from the player */
function tryRange(id: WeaponId): number {
  const { sim, p, step } = arena();
  p.weapons[0] = { id, tier: 1 };
  sim.fillWeapons(p);
  step(BTN_PRIMARY);
  let x = p.x;
  while (sim.bn) { x = sim.bx[0]!; step(); }
  return x - p.x;
}

/** Walking speed of a character without any changes, in units per second */
function tryWalk(): number {
  const { p, step } = arena();
  step(0, 1);
  return (p.x - p.px) / TICK;
}

/** None of this ever changes, so each thing is tried out once */
function once<A extends (string | number)[], R>(measure: (...a: A) => R): (...a: A) => R {
  const known = new Map<string, R>();
  return (...a) => {
    const k = a.join();
    if (!known.has(k)) known.set(k, measure(...a));
    return known.get(k)!;
  };
}
export const abilityEffect = once(tryAbility);
export const shotRange = once(tryRange);
const walkingSpeed = once(tryWalk);

/** Damage of one attack against a single target, all pellets hitting */
const attackDamage = (d: WeaponDef, tier: number) => d.damage * weaponTierFactor(tier) * (d.pellets ?? 1);
/** Damage per second at a tier. reloading: on average over emptying the weapon and loading it again. */
export function weaponDps(id: WeaponId, tier: number, reloading = false): number {
  const d = weaponAt(id, tier), damage = attackDamage(d, tier);
  if (!reloading || !d.feed) return damage / d.cooldown;
  const reload = d.reload! * (FEEDS[d.feed].single ? d.capacity! : 1);
  return (damage * d.capacity!) / ((d.capacity! - 1) * d.cooldown + Math.max(d.cooldown, reload));
}

// ── Rows ───────────────────────────────────────────────────────────

const keysOf = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as K[];
const percent = (v: number, signed = false) => v.toLocaleString(t.locale, { style: 'percent', signDisplay: signed ? 'exceptZero' : 'auto', maximumFractionDigits: 0 });
/** Damage at every tier with a decimal place if it starts small, otherwise as a whole number */
const amount = (first: number) => (v: number) => num(v, first < 10 ? 1 : 0);
const seconds = (v: number) => t.lab.seconds(num(v, v < 1 ? 2 : 1));
const degrees = (rad: number) => `${num((rad * 180) / Math.PI, 0)}°`;
/** A change in percent, good is green and bad is red */
const change = (v: number) => `<span class="${v < 0 ? 'neg' : 'pos'}">${percent(v, true)}</span>`;

/** A value for every tier, null where the thing does not have it */
type Value = [label: string, value: ((tier: number) => string) | null];

/** What is the same at every tier becomes a list, the rest a table with one column per tier */
function values(all: readonly Value[], tiers: number): { facts: string; table: string } {
  const list = Array.from({ length: tiers }, (_, i) => i + 1);
  const rows = all.flatMap(([label, value]) => (value ? [{ label, cells: list.map(value) }] : []));
  const fixed = rows.filter((r) => new Set(r.cells).size === 1), growing = rows.filter((r) => !fixed.includes(r));
  return {
    facts: `<dl>${fixed.map((r) => `<div><dt>${r.label}</dt><dd>${r.cells[0]}</dd></div>`).join('')}</dl>`,
    table: growing.length ? `<table><tr><th>${t.catalogue.tier}</th>${list.map((n) => `<th>${roman(n)}</th>`).join('')}</tr>${
      growing.map((r) => `<tr><td>${r.label}</td>${r.cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>` : '',
  };
}

interface Entry { kind: IconKind; id: string; html: string }
interface Section { id: keyof typeof t.catalogue.sections; note: string; entries: Entry[] }
interface Parts { name: string; tag?: string; rarity?: Rarity; price?: number; desc: string; below?: string; beside: string }

/** Looks like an offer in the shop, only larger */
const entry = (kind: IconKind, id: string, picture: string, p: Parts): Entry => ({
  kind, id,
  html: `<article class="row r${p.rarity ?? 0}" data-kind="${kind}" data-id="${id}"><em>${picture}</em><div><b>${p.name}</b>${p.tag ? `<small>${p.tag}</small>` : ''}<p>${p.desc}</p>${p.below ?? ''}</div><div>${p.beside}</div>${
    p.price === undefined ? '' : `<strong>${p.price} 🪙</strong>`}</article>`,
});

function characterEntry(id: CharacterId): Entry {
  const c = CHARACTERS[id], text = t.characters[id];
  const gear = [...c.weapons.map((w) => `${icon('weapon', w)} ${t.weapons[w].name}`), ...c.abilities.map((a) => `${icon('ability', a)} ${t.abilities[a].name}`)];
  const points = [...text.plus.map((s) => `<li class="pos">+ ${s}</li>`), ...text.minus.map((s) => `<li class="neg">− ${s}</li>`)];
  return entry('character', id, icon('character', id), {
    name: text.name, desc: text.desc,
    below: `<div class="gear">${gear.map((g) => `<span>${g}</span>`).join('')}</div>`,
    beside: `<div class="profile"><ul>${points.join('')}</ul><div class="mods">${modifiers(c.stats).join('') || `<span class="dim">${t.catalogue.plain}</span>`}</div></div>`,
  });
}

function weaponEntry(id: WeaponId): Entry {
  const d = weapon(id), v = t.catalogue.values, ranged = d.kind === 'ranged';
  const { facts, table } = values([
    [t.stats.damage, (n) => `${amount(d.damage)(d.damage * weaponTierFactor(n))}${(d.pellets ?? 1) > 1 ? ` × ${d.pellets}` : ''}`],
    [v.dps, (n) => num(weaponDps(id, n), 0)],
    [v.dpsReloading, d.feed ? (n) => num(weaponDps(id, n, true), 0) : null],
    [v.rate, (n) => num(1 / weaponAt(id, n).cooldown)],
    [t.stats.knock, (n) => num(weaponAt(id, n).knock, 0)],
    [v.supply, d.feed ? () => feedText(d) : null],
    [v.range, () => num(ranged ? Math.round(shotRange(id) / 10) * 10 : d.range! + PLAYER_RADIUS, 0)],
    [v.spread, d.spread ? () => `±${degrees(d.spread!)}` : null],
    [v.arc, d.arc ? () => degrees(d.arc!) : null],
    [t.stats.pierce, d.flame ? () => t.catalogue.all : d.pierce ? () => num(d.pierce!) : null],
    [v.blast, d.blast ? () => num(d.blast!) : null],
    [v.move, d.move === 1 ? null : () => change(d.move - 1)],
  ], MAX_WEAPON_TIER);
  return entry('weapon', id, icon('weapon', id), {
    name: t.weapons[id].name, tag: `${ranged ? t.shop.ranged : t.shop.melee} · ${t.rarity[d.rarity]}`, rarity: d.rarity, price: d.price, desc: t.weapons[id].desc, below: facts, beside: table,
  });
}

function abilityEntry(id: AbilityId): Entry {
  const d = ABILITIES[id], v = t.catalogue.values, first = abilityEffect(id, 1);
  const shown = (key: keyof Effect, format: (v: number) => string) => (first[key] > 0 ? (n: number) => format(abilityEffect(id, n)[key]) : null);
  const { facts, table } = values([
    [t.stats.cooldown, (n) => seconds(abilityCooldown(id, n, 0))],
    [t.stats.damage, shown('damage', amount(first.damage))],
    [v.dps, shown('dps', (x) => num(x, 0))],
    [v.duration, shown('seconds', seconds)],
    [t.stats.speed, shown('speed', (x) => percent(x, true))],
    [t.stats.attackSpeed, shown('attackSpeed', (x) => percent(x, true))],
    [v.radius, shown('radius', (x) => num(x, 0))],
    [v.stun, shown('stun', seconds)],
    [v.distance, shown('distance', (x) => num(x, 0))],
    [v.invulnerable, shown('invulnerable', seconds)],
    [v.throwing, id === 'grenade' ? () => `${num(throwDistance(0), 0)}–${num(throwDistance(1), 0)}` : null],
  ], MAX_ABILITY_TIER);
  return entry('ability', id, icon('ability', id), {
    name: t.abilities[id].name, tag: t.rarity[d.rarity], rarity: d.rarity, price: d.price, desc: t.abilities[id].desc, below: facts, beside: table,
  });
}

function itemEntry(id: ItemId): Entry {
  const d = ITEMS[id];
  return entry('item', id, icon('item', id), {
    name: t.items[id], tag: t.rarity[d.rarity], rarity: d.rarity, price: d.price, desc: t.itemDescs[id], beside: `<div class="mods">${modifiers(d.mods).join('')}</div>`,
  });
}

function enemyEntry(d: ZombieDef, i: number): Entry {
  const v = t.catalogue.values;
  // The boss has its own waves instead of a first one
  const bossWaves = Array.from({ length: 30 }, (_, w) => w + 1).filter(isBossWave).slice(0, 3);
  const { facts } = values([
    [v.health, () => num(d.hp, 0)],
    [t.stats.damage, () => num(d.damage)],
    [t.stats.speed, () => t.catalogue.ofYours(percent(d.speed / walkingSpeed()))],
    [v.coins, () => `${d.coins} 🪙`],
    [v.knocked, () => percent(d.push)],
    i === Z_BOSS ? [v.waves, () => `${bossWaves.join(', ')} …`] : [v.from, () => num(d.from)],
  ], 1);
  return entry('enemy', String(i), icon('enemy', i), { name: t.enemies[i] ?? `#${i}`, desc: t.enemyDescs[i] ?? '', beside: facts });
}

/** Common things first, otherwise in the order of content.ts */
const byRarity = <K extends string>(all: Record<K, { rarity: Rarity }>) => keysOf(all).sort((a, b) => all[a].rarity - all[b].rarity);

/** The whole content in the current language */
export function sections(): Section[] {
  const n = t.catalogue.notes, weapons = byRarity(WEAPONS), kind = (k: WeaponDef['kind']) => weapons.filter((id) => weapon(id).kind === k);
  return [
    { id: 'characters', note: n.characters(num(BASE_STATS.maxHp), num(BASE_STATS.crit)), entries: keysOf(CHARACTERS).map(characterEntry) },
    { id: 'weapons', note: n.weapons(num(PLAYER_RADIUS * 2)), entries: [...kind('ranged'), ...kind('melee')].map(weaponEntry) },
    { id: 'abilities', note: n.abilities, entries: byRarity(ABILITIES).map(abilityEntry) },
    { id: 'items', note: n.items, entries: byRarity(ITEMS).map(itemEntry) },
    { id: 'enemies', note: n.enemies, entries: ZOMBIES.map(enemyEntry) },
  ];
}

// ── Screen ─────────────────────────────────────────────────────────

/** Part of the list that stays visible above and below the selected row */
const MARGIN = 90;

export class Catalogue {
  sound: (k: 'move' | 'ok') => void = () => {};
  private list!: HTMLElement;
  private rows: HTMLElement[] = [];
  private tabs: HTMLElement[] = [];
  private heads: HTMLElement[] = [];
  /** Section of each row */
  private of: number[] = [];
  private cursor = 0;
  /** Where the list is gliding to, null while it stands still or is moved by the mouse */
  private target: number | null = null;
  /** Position of the list after the last frame. If it differs, somebody has used the mouse. */
  private seen = 0;
  private last = 0;

  constructor(private readonly root: HTMLElement, close: () => void) {
    root.addEventListener('wheel', () => { this.target = null; }, { passive: true });
    root.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('button');
      if (!b) return;
      b.blur(); // the keys belong to the list
      this.sound('ok');
      if (b.dataset.tab === undefined) close(); else this.jump(Number(b.dataset.tab));
    });
  }

  /** Call it after the screen has become visible */
  open(): void {
    const all = sections(), text = t.catalogue;
    this.root.innerHTML = `<header><h2>${text.title}</h2><nav>${all.map((s, i) => `<button tabindex="-1" data-tab="${i}">${text.sections[s.id]}</button>`).join('')}</nav><button tabindex="-1" class="back">${text.back}</button></header>
      <div class="entries" tabindex="-1">${all.map((s) => `<section><h3>${text.sections[s.id]}</h3><p class="note">${s.note}</p>${s.entries.map((e) => e.html).join('')}</section>`).join('')}</div>
      <p class="note">${text.hint}</p>`;
    const find = (what: string) => [...this.root.querySelectorAll<HTMLElement>(what)];
    this.list = this.root.querySelector<HTMLElement>('.entries')!;
    this.rows = find('.row');
    this.tabs = find('nav button');
    this.heads = find('section');
    this.of = all.flatMap((s, i) => s.entries.map(() => i));
    this.list.focus({ preventScroll: true }); // for the keys the browser scrolls with, like Page down
    this.list.scrollTop = this.seen = 0;
    this.target = null;
    this.select(0, true);
  }

  /** Reacts to a device. True: it wants to leave. */
  input(m: MenuInput): boolean {
    if (m.back || (m.start && !m.enter)) return true;
    const n = this.tabs.length, by = m.down ? 1 : m.up ? -1 : 0;
    if (m.left || m.right) this.jump((this.of[this.cursor]! + (m.right ? 1 : n - 1)) % n);
    else if (by) {
      const next = Math.min(this.rows.length - 1, Math.max(0, this.cursor + by));
      this.select(next, true);
      this.reveal(this.rows[next]!);
    } else return false;
    this.sound('move');
    return false;
  }

  /** Call once per frame while the screen is open */
  update(now: number): void {
    const { list } = this, dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.target !== null) {
      const left = this.target - list.scrollTop, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (calm || Math.abs(left) < 2) { list.scrollTop = this.target; this.target = null; }
      else list.scrollTop += Math.sign(left) * Math.max(1, Math.abs(left) * (1 - Math.exp(-14 * dt)));
      this.seen = list.scrollTop;
    } else if (Math.abs(list.scrollTop - this.seen) > 1) {
      this.seen = list.scrollTop;
      this.select(this.inView(), false);
    }
  }

  private get end(): number { return this.list.scrollHeight - this.list.clientHeight; }

  /** keys: the selection is only shown to those who move it, for the mouse it would just get in the way */
  private select(i: number, keys: boolean): void {
    this.cursor = i;
    this.rows.forEach((r, n) => r.classList.toggle('cur', keys && n === i));
    this.tabs.forEach((b, n) => b.classList.toggle('cur', n === this.of[i]));
  }
  private jump(section: number): void {
    this.select(this.of.indexOf(section), true);
    this.target = Math.min(this.end, section ? this.heads[section]!.offsetTop - 8 : 0);
  }
  /** Scrolls just as far as necessary */
  private reveal(row: HTMLElement): void {
    const from = this.target ?? this.list.scrollTop, top = row.offsetTop - MARGIN, bottom = row.offsetTop + row.offsetHeight + MARGIN - this.list.clientHeight;
    this.target = Math.max(0, Math.min(this.end, Math.max(bottom, Math.min(top, from))));
  }
  /** The row somebody is reading: at the top of the window in the beginning, at the bottom in the end, so that every section gets its turn. */
  private inView(): number {
    const line = this.list.scrollTop + this.list.clientHeight * (this.list.scrollTop / Math.max(1, this.end));
    return Math.max(0, this.rows.filter((r) => r.offsetTop <= line).length - 1);
  }
}
