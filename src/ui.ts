import { DEFAULTS, LAYOUT_IDS, actionsOf, isMouse, type Action, type LayoutId, type Layouts } from './controls';
import { t } from './i18n';
import { keyLabel, type Device, type Labels, type MenuInput } from './input';
import { CODE_LENGTH, NAME_LENGTH, type Profile, type Seat } from './net/protocol';
import { PLAYER_CSS } from './render/renderer';
import {
  ABILITIES, CHARACTERS, FEEDS, ITEMS, LOW_AMMO, MAX_ABILITY_TIER, MAX_WEAPON_TIER, STAT_FLAG, STAT_PERCENT, abilityCooldown, isBossWave, supplyAmount, weapon, weaponAt, weaponTierFactor,
  type CharacterId, type ItemId, type Stats, type WeaponDef, type WeaponId,
} from './sim/content';
import type { Offer, Player, Sim } from './sim/sim';

const $ = (id: string) => document.getElementById(id)!;
export const roman = (n: number) => ['', 'I', 'II', 'III', 'IV'][n] ?? String(n);
/** Names are typed by other people, they must never become HTML. The name of a key can be a character like <, too. */
const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const key = (l: string) => `<kbd>${escape(l)}</kbd>`;
const keys = (codes: readonly string[]) => codes.map((k) => key(keyLabel(k))).join(' ');
const kindIcon = (id: WeaponId) => (weapon(id).kind === 'melee' ? '🗡️' : '🔫');
export const num = (v: number, digits = 1) => v.toLocaleString(t.locale, { maximumFractionDigits: digits });
const sign = (k: keyof Stats, v: number) => (STAT_FLAG.has(k) ? '' : `${v > 0 ? '+' : ''}${num(v)}${STAT_PERCENT.has(k) ? (t.locale.startsWith('de') ? ' %' : '%') : ''}`);

/** A number of shots in the unit of the weapon: litres always with one decimal */
const supply = (d: WeaponDef, shots: number) => supplyAmount(d, shots).toLocaleString(t.locale, { minimumFractionDigits: d.litres ? 1 : 0, maximumFractionDigits: 1 });
const fullSupply = (d: WeaponDef) => num(supplyAmount(d, d.capacity!));
/** What a gun is fed with and how long it takes to reload */
export const feedText = (d: WeaponDef) => (d.feed ? `${FEEDS[d.feed].icon} ${t.feeds[d.feed].amount(fullSupply(d))}, ${(FEEDS[d.feed].single ? t.shop.perRound : t.shop.reloadTime)(num(d.reload!, 2))}` : '');
/** Changes of the stats, good ones green and bad ones red */
export const modifiers = (mods: Partial<Stats>) => (Object.entries(mods) as [keyof Stats, number][]).map(([k, v]) => `<span class="${v < 0 ? 'neg' : 'pos'}">${`${sign(k, v)} ${t.stats[k]}`.trim()}</span>`);

/** Who sits there, what they start with and what they are good and bad at. Own seats get arrows to change it. */
function character(id: CharacterId, seat: number, own: boolean): string {
  const c = CHARACTERS[id], text = t.characters[id];
  const arrow = (step: number, label: string) => (own ? `<button tabindex="-1" data-seat="${seat}" data-step="${step}">${label}</button>` : '');
  const gear = [...c.weapons.map((w) => `${kindIcon(w)} ${t.weapons[w].name}`), ...c.abilities.map((a) => `${ABILITIES[a].icon} ${t.abilities[a].name}`)];
  return `<div class="who">${arrow(-1, '◀')}<em>${c.icon}</em>${arrow(1, '▶')}</div><strong>${text.name}</strong><p>${text.desc}</p>
    <div class="gear">${gear.map((g) => `<span>${g}</span>`).join('')}</div>
    <ul>${text.plus.map((s) => `<li class="pos">+ ${s}</li>`).join('')}${text.minus.map((s) => `<li class="neg">− ${s}</li>`).join('')}</ul>`;
}

export type Screen = 'title' | 'setup' | 'code' | 'connecting' | 'lobby' | 'game' | 'shop' | 'pause' | 'settings' | 'controls' | 'catalogue' | 'over';

/** Where shop actions go: straight into the local simulation or to the server */
export interface ShopActions {
  buy(pid: number, index: number, slot: 0 | 1): void;
  reroll(pid: number): void;
  ready(pid: number, on: boolean): void;
}

/** A player at this screen and the device that controls it */
export interface LocalPlayer { pid: number; device: Device }

/** All menus and displays as HTML above the playing field. Works with every controller, keyboard and mouse. */
export class Ui {
  private cursor = new Map<number, number>();
  private shopHtml = new Map<number, string>();
  private slotHtml = new Map<string, string>();
  private hudParts = new Map<number, { hp: HTMLElement; hpText: HTMLElement; money: HTMLElement | null; cells: HTMLElement[]; cds: HTMLElement[]; ammo: HTMLElement[]; names: HTMLElement[]; reloads: HTMLElement[]; root: HTMLElement }>();
  private hudKey = '';
  private bannerTimer = 0;
  menuIndex = 0;
  sound: (k: 'move' | 'ok' | 'no') => void = () => {};
  /** Chosen names as plain text, empty if there is none */
  playerName: (pid: number) => string = () => '';
  deviceName: (d: Device) => string = () => '';

  /** What a player is called, as HTML */
  name(pid: number, short = false): string {
    return escape(this.playerName(pid)) || (short ? t.hud.short(pid + 1) : t.hud.player(pid + 1));
  }
  /** The same, computer players are marked */
  private called(p: Player): string {
    return p.cpu ? `${this.name(p.id)} (${t.hud.bot})` : this.name(p.id);
  }

  show(s: Screen): void {
    document.body.dataset.screen = s;
    this.menuIndex = 0;
  }

  /** Forget cached HTML after a change of language */
  refresh(): void {
    this.hudKey = '';
    this.shopHtml.clear();
  }

  private set(id: string, html: string): void { fill($(id), html); }

  /** Replaces only the slots that changed, otherwise somebody joining would interrupt others typing their name. */
  private slots(id: string, list: readonly string[]): void {
    const box = $(id);
    list.forEach((html, i) => {
      const old = box.children[i], k = `${id}${i}`;
      if (old && this.slotHtml.get(k) === html) return;
      this.slotHtml.set(k, html);
      // Changing the own character while typing: the name so far is kept
      if (old?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      if (old) old.outerHTML = html; else box.insertAdjacentHTML('beforeend', html);
    });
  }
  /** Fills in the names outside of the HTML, so that a changed name does not replace its own input */
  private fillNames(id: string, devices: readonly Device[]): void {
    for (const e of $(id).querySelectorAll('input')) {
      const d = devices.find((x) => x.id === e.dataset.device), name = d ? this.deviceName(d) : '';
      if (e !== document.activeElement && e.value !== name) e.value = name;
    }
  }
  private nameInput(d: Device): string {
    return `<input class="name" data-device="${d.id}" maxlength="${NAME_LENGTH}" placeholder="${t.title.name}" aria-label="${t.title.name}" autocomplete="off" spellcheck="false">`;
  }

  /** One way to join per kind of device. There is only one keyboard, so it is not offered twice. */
  private joinHint(joined: readonly Device[]): string {
    return `${joined.some((d) => d.kind === 'keyboard') ? '' : `${key(t.keyNames.Space)} ${t.devices.keyboard}<br>`}${key('A')} ${t.devices.pad}`;
  }

  /** Vertical menu. The entry at menuIndex is highlighted. */
  list(id: string, entries: readonly string[]): void {
    this.set(id, entries.map((e, i) => `<button class="${i === this.menuIndex ? 'cur' : ''}" data-i="${i}">${e}</button>`).join(''));
  }

  toast(message: string, bad = false): void {
    const e = document.createElement('div');
    e.textContent = message;
    if (bad) e.className = 'bad';
    $('toasts').append(e);
    setTimeout(() => e.remove(), bad ? 6000 : 3500);
  }

  status(message: string | null): void {
    const e = $('netStatus');
    e.hidden = message === null;
    text(e, message ?? '');
  }

  // ── Title and lobby ──────────────────────────────────────────────

  title(joined: readonly Device[], devices: readonly Device[], chars: readonly CharacterId[], best: number, entries: readonly string[], layouts: Layouts): void {
    this.slots('slots', [0, 1, 2, 3].map((i) => {
      const d = joined[i];
      return d
        ? `<div class="slot on" style="--c:${PLAYER_CSS[i]}"><b>${t.hud.player(i + 1)}</b>${this.nameInput(d)}<span>${d.name}</span>${character(chars[i]!, i, true)}<small>${key(d.menuLabels[2])} ${t.title.leave}</small></div>`
        : `<div class="slot"><b>${t.title.free}</b><span>${this.joinHint(joined)}</span></div>`;
    }));
    this.fillNames('slots', joined);
    const pads = devices.filter((d) => d.id.startsWith('pad') && d.connected).length;
    text($('padinfo'), pads ? t.title.pads(pads) : t.title.noPads);
    text($('best'), best ? t.title.best(best) : '');
    this.list('titleList', entries);
    this.keysTable(layouts);
  }

  private keysTable(layouts: Layouts): void {
    const buttons: Action[] = ['primary', 'secondary', 'ability1', 'ability2', 'reload'];
    const cells = (tag: string, all: string[]) => `<tr>${all.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
    this.set('keysTable', cells('th', ['', t.keys.move, t.keys.aim, ...buttons.map((a) => t.actions[a]), t.keys.menu]) + LAYOUT_IDS.map((id) => {
      const l = layouts[id], four = (all: Action[], stick: string) => (l[all[0]!] ? keys(all.map((a) => l[a]![0]!)) : stick);
      const aim = `${id === 'keyboard' ? `${t.keys.mouse} / ` : ''}${four(['aimUp', 'aimLeft', 'aimDown', 'aimRight'], t.keys.rightStick)}`;
      // The mouse button and the first key, further ones are in the settings
      const first = (a: Action) => keys([l[a]!.find(isMouse), l[a]!.find((k) => !isMouse(k))].filter((k) => k !== undefined));
      return cells('td', [t.devices[id], four(['up', 'left', 'down', 'right'], t.keys.leftStick), aim, ...buttons.map(first), key(menuKey(id))]);
    }).join(''));
  }

  setup(entries: readonly string[]): void {
    this.list('setupList', entries);
  }

  code(letters: string, cursor: number): void {
    this.set('codeBoxes', Array.from({ length: CODE_LENGTH }, (_, i) => `<i class="${i === cursor ? 'cur' : ''}">${letters[i] ?? ''}</i>`).join(''));
  }

  /** summary: the settings as text, for those who cannot change them */
  lobby(code: string, seats: readonly Seat[], chars: readonly CharacterId[], profiles: readonly Profile[], locals: readonly LocalPlayer[], entries: readonly string[], summary: string): void {
    text($('lobbyCode'), code);
    text($('lobbySettings'), summary);
    this.slots('lobbySeats', seats.slice(0, 4).map((s, i) => {
      if (s === 'bot') return `<div class="slot on" style="--c:${PLAYER_CSS[i]}"><b>${t.hud.player(i + 1)}</b><span>${t.hud.bot}</span></div>`;
      if (s === 'empty') return `<div class="slot"><b>${t.title.free}</b><span>${t.online.addHint}<br>${this.joinHint(locals.map((l) => l.device))}</span></div>`;
      const d = locals.find((l) => l.pid === i)?.device, kind = profiles[i]?.device, device = d ? d.name : kind ? t.devices[kind] : '';
      return `<div class="slot on" style="--c:${PLAYER_CSS[i]}"><b>${d ? t.hud.player(i + 1) : this.name(i)}</b>${d ? this.nameInput(d) : ''}<span>${s === 'here' ? t.online.here : s === 'away' ? t.online.away : t.online.remote}</span>${character(chars[i]!, i, !!d)}${device ? `<small>${device}</small>` : ''}</div>`;
    }));
    this.fillNames('lobbySeats', locals.map((l) => l.device));
    this.list('lobbyList', entries);
  }

  // ── HUD ──────────────────────────────────────────────────────────

  hud(sim: Sim, locals: readonly LocalPlayer[], bots: ReadonlySet<number>): void {
    const title = (name: string, tier: number) => `${name}${tier > 1 ? ` ${roman(tier)}` : ''}`;
    const labels = new Map<number, Labels>(locals.map((l) => [l.pid, l.device.labels]));
    // Own players first. Opponents of the lab have no panel.
    const list = sim.players.filter((p) => !p.gone && !p.team).sort((a, b) => Number(labels.has(b.id)) - Number(labels.has(a.id)) || a.id - b.id);
    const k = list.map((p) => (labels.has(p.id) ? `${p.id}${labels.get(p.id)}${p.weapons.map((w) => w.id + w.tier)}${p.abilities.map((a) => a.id + a.tier)}` : `${p.id}${bots.has(p.id)}${p.cpu}`) + this.name(p.id)).join(';');
    if (k !== this.hudKey) {
      this.hudKey = k;
      $('players').innerHTML = list.map((p) => {
        const l = labels.get(p.id), bar = '<div class="bar"><i></i><span></span></div>';
        if (!l) return `<div class="pl far" style="--c:${PLAYER_CSS[p.id]}"><div class="top"><b>${this.name(p.id, true)}</b>${bar}</div>${bots.has(p.id) || p.cpu ? `<small>${p.cpu ? `${t.hud.bot} · ${t.setup.skills[p.cpu]}` : t.hud.bot}</small>` : ''}</div>`;
        const cell = (icon: string, name: string, tier: number, lab: string, extra = '') => `<div class="cell"><i class="cd"></i><em>${icon}</em><span>${title(name, tier)}</span>${extra}${key(lab)}</div>`;
        return `<div class="pl" style="--c:${PLAYER_CSS[p.id]}"><div class="top"><b>${this.name(p.id, true)}</b>${bar}<u></u></div><div class="cells">${
          p.weapons.map((w, n) => cell(kindIcon(w.id), t.weapons[w.id].name, w.tier, l[n]!, '<b class="ammo"></b><i class="rl"></i>')).join('')}${
          p.abilities.map((a, n) => cell(ABILITIES[a.id].icon, t.abilities[a.id].name, a.tier, l[n + 2]!)).join('')}</div></div>`;
      }).join('');
      this.hudParts = new Map(list.map((p, i) => {
        const r = $('players').children[i] as HTMLElement;
        return [p.id, {
          root: r, hp: r.querySelector<HTMLElement>('.bar i')!, hpText: r.querySelector<HTMLElement>('.bar span')!, money: r.querySelector<HTMLElement>('u'),
          cells: [...r.querySelectorAll<HTMLElement>('.cell')], cds: [...r.querySelectorAll<HTMLElement>('.cd')],
          ammo: [...r.querySelectorAll<HTMLElement>('.ammo')], names: [...r.querySelectorAll<HTMLElement>('.cell span')], reloads: [...r.querySelectorAll<HTMLElement>('.rl')],
        }];
      }));
    }
    for (const p of list) {
      const h = this.hudParts.get(p.id)!;
      h.root.classList.toggle('dead', !p.alive);
      h.root.classList.toggle('low', p.alive && p.hp < p.stats.maxHp * 0.3);
      h.hp.style.transform = `scaleX(${Math.min(1, Math.max(0, p.hp / p.stats.maxHp))})`;
      text(h.hpText, p.alive ? `${Math.ceil(p.hp)} / ${Math.round(p.stats.maxHp)}` : h.money ? (sim.lab ? t.lab.down : t.hud.down) : '✖');
      if (!h.money) continue;
      text(h.money, `${Math.floor(p.money)} 🪙`);
      p.abilities.forEach((a, n) => { h.cds[n + 2]!.style.transform = `scaleY(${Math.min(1, p.abilityCd[n]! / abilityCooldown(a.id, a.tier, p.stats.cooldown))})`; });
      h.cells.forEach((c, n) => c.classList.toggle('act', n === p.active));
      p.weapons.forEach((w, n) => {
        const d = weapon(w.id), endless = p.stats.endless > 0, left = p.ammo[n]!;
        const busy = !!d.feed && n === p.active && p.reload > 0;
        text(h.ammo[n]!, !d.feed ? '' : `${FEEDS[d.feed].icon} ${endless ? '∞' : t.feeds[d.feed].gauge(supply(d, left), fullSupply(d))}`);
        text(h.names[n]!, busy ? t.feeds[d.feed!].reloading : title(t.weapons[w.id].name, w.tier));
        h.cells[n]!.classList.toggle('scarce', !!d.feed && !endless && left <= d.capacity! * LOW_AMMO);
        // Single rounds fill the bar in steps, everything else in one long go
        const done = !busy ? 0 : FEEDS[d.feed!].single ? left / d.capacity! : 1 - p.reload / d.reload!;
        h.reloads[n]!.style.transform = `scaleX(${Math.min(1, Math.max(0, done))})`;
      });
    }
    text($('wave'), t.hud.wave(sim.wave));
    text($('left'), sim.phase === 'cleared' ? t.hud.cleared : t.hud.left(sim.remaining));
  }

  banner(title: string, sub: string): void {
    const b = $('banner');
    b.innerHTML = `<b>${title}</b><span>${sub}</span>`;
    b.classList.remove('go');
    void b.offsetWidth;
    b.classList.add('go');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = window.setTimeout(() => b.classList.remove('go'), 2400);
  }

  // ── Shop ─────────────────────────────────────────────────────────

  openShop(locals: readonly LocalPlayer[]): void {
    this.cursor = new Map(locals.map((l) => [l.pid, 1]));
    this.shopHtml.clear();
    $('shopCols').innerHTML = locals.map((l) => `<section class="col" data-p="${l.pid}" style="--c:${PLAYER_CSS[l.pid]}"></section>`).join('');
  }

  /** Rows: 0-4 offers, 5 reroll, 6 ready */
  shopInput(sim: Sim, pid: number, m: MenuInput, act: ShopActions): void {
    const p = sim.players[pid]!;
    if (m.enter) { this.sound('ok'); act.ready(pid, !p.ready); return; }
    if (p.ready) {
      if (m.back || m.confirm) { act.ready(pid, false); this.sound('move'); }
      return;
    }
    const last = p.offers.length + 1, before = this.cursor.get(pid) ?? 1;
    let c = before;
    if (m.up) c = c === 0 ? last : c - 1;
    if (m.down) c = c === last ? 0 : c + 1;
    if (c !== before) { this.cursor.set(pid, c); this.sound('move'); }
    if (m.confirm) this.act(p, c, 0, act);
    else if (m.alt) this.act(p, c, 1, act);
    else if (m.extra) act.reroll(pid);
    else if (m.back) this.cursor.set(pid, last);
  }

  private act(p: Player, row: number, slot: 0 | 1, act: ShopActions): void {
    const n = p.offers.length;
    if (row < n) act.buy(p.id, row, slot);
    else if (row === n) act.reroll(p.id);
    else { this.sound('ok'); act.ready(p.id, true); }
  }

  shopClick(sim: Sim, target: HTMLElement, act: ShopActions): void {
    const row = target.closest<HTMLElement>('[data-row]'), col = target.closest<HTMLElement>('[data-p]');
    if (!row || !col) return;
    const pid = Number(col.dataset.p), r = Number(row.dataset.row), p = sim.players[pid]!;
    if (p.ready) { act.ready(pid, false); return; }
    this.cursor.set(pid, r);
    const slot = target.closest<HTMLElement>('[data-slot]')?.dataset.slot, o = p.offers[r];
    // New weapons and abilities need a slot, so the first click only selects
    if (o && needsSlot(o, p) && slot === undefined) return;
    this.act(p, r, slot === '1' ? 1 : 0, act);
  }

  shop(sim: Sim, locals: readonly LocalPlayer[], secondsLeft: number): void {
    text($('shopTitle'), t.shop.title(sim.wave));
    text($('shopSub'), `${isBossWave(sim.wave + 1) ? t.shop.nextBoss : t.shop.next(sim.wave + 1)}${secondsLeft ? ` · ${t.shop.timeLeft(secondsLeft)}` : ''}`);
    const others = sim.players.filter((p) => !p.gone && !locals.some((l) => l.pid === p.id));
    this.set('shopTeam', others.map((p) => `<span class="${p.ready ? 'ok' : ''}" style="--c:${PLAYER_CSS[p.id]}">${this.called(p)} ${p.ready ? '✓' : '…'}</span>`).join(''));
    locals.forEach(({ pid, device }, i) => {
      const p = sim.players[pid], el = $('shopCols').children[i] as HTMLElement | undefined;
      if (!p || !el) return;
      const html = this.column(sim, p, device.labels, device.menuLabels, device.enterLabel, this.cursor.get(pid) ?? 1);
      if (html === this.shopHtml.get(pid)) return;
      this.shopHtml.set(pid, html);
      el.innerHTML = html;
      el.classList.toggle('ready', p.ready);
      el.querySelector('.cur')?.scrollIntoView({ block: 'nearest' });
    });
  }

  private column(sim: Sim, p: Player, l: Labels, menu: Labels, enter: string | null, cur: number): string {
    const n = p.offers.length, cls = (r: number, extra = '') => `row ${extra} ${r === cur && !p.ready ? 'cur' : ''}`;
    const load = p.weapons.map((w, i) => `<div>${key(l[i]!)}<em>${kindIcon(w.id)}</em>${t.weapons[w.id].name} ${roman(w.tier)}</div>`).join('')
      + p.abilities.map((a, i) => `<div>${key(l[i + 2]!)}<em>${ABILITIES[a.id].icon}</em>${t.abilities[a.id].name} ${roman(a.tier)}</div>`).join('');
    const stats = (Object.keys(t.stats) as (keyof Stats)[]).filter((k) => k !== 'maxHp' && p.stats[k] !== 0)
      .map((k) => `<span class="${p.stats[k] < 0 ? 'neg' : ''}">${t.stats[k]} <b>${sign(k, p.stats[k])}</b></span>`).join('');
    const items = (Object.entries(p.items) as [ItemId, number][]).map(([id, c]) => `<i title="${t.items[id]}">${ITEMS[id].icon}${c > 1 ? `<sub>${c}</sub>` : ''}</i>`).join('');
    return `<header><b>${this.name(p.id)}</b><strong>${Math.floor(p.money)} 🪙</strong></header>
      <div class="hp"><i style="transform:scaleX(${p.hp / p.stats.maxHp})"></i><span>${t.shop.health(Math.ceil(p.hp), Math.round(p.stats.maxHp))}</span></div>
      <div class="load">${load}</div>
      ${p.offers.map((o, r) => this.offer(o, p, r, menu, cls(r, `r${o.kind === 'medkit' ? 0 : o.rarity} ${o.sold ? 'sold' : ''} ${o.price > p.money ? 'poor' : ''}`), r === cur && !p.ready)).join('')}
      <div class="foot"><div class="${cls(n, `btn ${sim.rerollPrice(p) > p.money ? 'poor' : ''}`)}" data-row="${n}">${key(menu[3])} ${t.shop.reroll} <b>${sim.rerollPrice(p)} 🪙</b></div>
      <div class="${cls(n + 1, 'btn go')}" data-row="${n + 1}">${enter ? `${key(enter)} ` : ''}<span>${p.ready ? t.shop.waiting : t.shop.ready}</span></div></div>
      <div class="items">${items}</div><div class="stats">${stats}</div>`;
  }

  private offer(o: Offer, p: Player, r: number, l: Labels, cls: string, sel: boolean): string {
    let icon = '⛑️', { name, tag, desc } = t.shop.medkit, hint = `${key(l[0])} ${t.shop.buy}`;
    if (o.kind === 'item') {
      const d = ITEMS[o.id];
      icon = d.icon; name = t.items[o.id]; tag = t.rarity[o.rarity]!;
      desc = modifiers(d.mods).join(', ');
    } else if (o.kind === 'weapon') {
      const d = weapon(o.id), own = p.weapons.find((w) => w.id === o.id), tier = Math.min(MAX_WEAPON_TIER, own ? own.tier + 1 : 1);
      icon = kindIcon(o.id); name = `${t.weapons[o.id].name}${own ? ` ${roman(tier)}` : ''}`;
      tag = `${d.kind === 'melee' ? t.shop.melee : t.shop.ranged} · ${t.rarity[o.rarity]}`;
      const dmg = `${Math.round(d.damage * weaponTierFactor(tier))}${(d.pellets ?? 1) > 1 ? `×${d.pellets}` : ''}`;
      desc = `${own ? `<span class="pos">${t.shop.upgrade}</span> ` : ''}${t.weapons[o.id].desc} <span class="dim">${t.shop.weaponStats(dmg, num(1 / weaponAt(o.id, tier).cooldown))}${d.feed ? ` · ${feedText(d)}` : ''}</span>`;
    } else if (o.kind === 'ability') {
      const own = p.abilities.find((a) => a.id === o.id), tier = Math.min(MAX_ABILITY_TIER, own ? own.tier + 1 : 1);
      icon = ABILITIES[o.id].icon; name = `${t.abilities[o.id].name}${own ? ` ${roman(tier)}` : ''}`; tag = `${t.shop.ability} · ${t.rarity[o.rarity]}`;
      desc = `${own ? `<span class="pos">${t.shop.upgrade}</span> ` : ''}${t.abilities[o.id].desc} <span class="dim">${t.shop.cooldown(Math.round(abilityCooldown(o.id, tier, p.stats.cooldown)))}</span>`;
    }
    if (needsSlot(o, p)) {
      const cur = o.kind === 'weapon' ? p.weapons.map((w) => t.weapons[w.id].name) : p.abilities.map((a) => t.abilities[a.id].name);
      hint = cur.map((c, i) => `<button data-slot="${i}">${key(l[i]!)} ${t.shop.replaces(c)}</button>`).join('');
    }
    return `<div class="${cls}" data-row="${r}"><em>${icon}</em><div><b>${name}</b><small>${tag}</small><p>${desc}</p>${sel && !o.sold ? `<div class="hint">${hint}</div>` : ''}</div><strong>${o.sold ? t.shop.sold : `${o.price} 🪙`}</strong></div>`;
  }

  // ── Pause and game over ──────────────────────────────────────────

  pause(entries: readonly string[]): void {
    this.list('pauseList', entries);
  }

  /** Below the title of the pause menu, the settings and the keys. owner: whose menu it is, null if that goes without saying. note: HTML */
  menuHead(owner: number | null, note: string): void {
    const html = `${owner === null ? '' : `<b style="--c:${PLAYER_CSS[owner]}">${t.menu.whose(this.name(owner))}</b>`}${note ? `<span>${note}</span>` : ''}`;
    for (const e of document.querySelectorAll<HTMLElement>('.whose')) fill(e, html);
  }

  /** Above everything else: who has paused the online game, then the countdown for everybody. null: nothing to say */
  hold(pause: { by: number; countdown: number } | null): void {
    const e = $('hold');
    e.hidden = !pause;
    if (!pause) return;
    e.classList.toggle('count', pause.countdown > 0);
    const who = this.name(pause.by);
    fill(e, pause.countdown ? `<b>${pause.countdown}</b><span>${t.online.goesOn}</span>` : `<h2 style="--c:${PLAYER_CSS[pause.by]}">${t.online.pausedBy(who)}</h2><span>${t.online.hasToContinue(who)}</span>`);
  }

  settings(entries: readonly string[], pads: number): void {
    text($('settingsNote'), pads ? '' : t.title.noPads);
    this.list('settingsList', entries);
  }

  /** The keys of one layout. asking: the action that waits for its new key */
  controls(id: LayoutId, layouts: Layouts, asking: Action | null, before: string, after: readonly string[]): void {
    const rows = actionsOf(DEFAULTS[id]).map((a) => `<span>${t.actions[a]}</span><span>${a === asking ? `<em>${id === 'pad' ? t.settings.pressPad : t.settings.press}</em>` : keys(layouts[id][a]!)}</span>`);
    this.list('controlsList', [before, ...rows, ...after]);
    this.set('menuKey', `${t.settings.openMenu}: ${key(menuKey(id))}`);
    if (this.shownRow === this.menuIndex) return;
    this.shownRow = this.menuIndex;
    $('controlsList').children[this.menuIndex]?.scrollIntoView({ block: 'nearest' });
  }
  private shownRow = -1;

  over(sim: Sim, record: boolean, entries: readonly string[]): void {
    const time = `${Math.floor(sim.time / 60)}:${String(Math.floor(sim.time % 60)).padStart(2, '0')}`;
    const summary = t.over.summary(sim.wave, time);
    this.set('overText', `<h2>${t.over.title}</h2><p>${record ? t.over.record + summary : summary[0]!.toUpperCase() + summary.slice(1)}</p><table><tr><th></th><th>${t.over.kills}</th><th>${t.over.damage}</th></tr>${
      sim.players.filter((p) => !p.gone && !p.team).map((p) => `<tr style="--c:${PLAYER_CSS[p.id]}"><td><b>${this.called(p)}</b></td><td>${p.kills}</td><td>${num(p.damage, 0)}</td></tr>`).join('')}</table>`);
    this.list('overList', entries);
  }
}

/** Opens the menu and cannot be changed */
const menuKey = (id: LayoutId): string => (id === 'pad' ? 'Start' : 'Esc');

function needsSlot(o: Offer, p: Player): boolean {
  return (o.kind === 'weapon' && !p.weapons.some((w) => w.id === o.id)) || (o.kind === 'ability' && !p.abilities.some((a) => a.id === o.id));
}
function text(e: HTMLElement, s: string): void {
  if (e.textContent !== s) e.textContent = s;
}
function fill(e: HTMLElement, html: string): void {
  if (e.dataset.html === html) return;
  e.dataset.html = html;
  e.innerHTML = html;
}
