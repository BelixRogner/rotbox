import type { Device, MenuInput } from './input';
import { PLAYER_CSS } from './render/renderer';
import {
  ABILITIES, ITEMS, MAX_ABILITY_TIER, MAX_WEAPON_TIER, RARITY_LABEL, STAT_LABEL, STAT_PERCENT, abilityCooldown, isBossWave, weapon,
  weaponTierFactor, type Stats, type WeaponId,
} from './sim/content';
import type { Offer, Player, Sim } from './sim/sim';

const $ = (id: string) => document.getElementById(id)!;
const roman = (n: number) => ['', 'I', 'II', 'III', 'IV'][n] ?? String(n);
const key = (l: string) => `<kbd>${l}</kbd>`;
const kindIcon = (id: WeaponId) => (weapon(id).kind === 'melee' ? '🗡️' : '🔫');
const sign = (k: keyof Stats, v: number) => `${v > 0 ? '+' : ''}${Number(v.toFixed(1)).toLocaleString('de-DE')}${STAT_PERCENT.has(k) ? ' %' : ''}`;

export type Screen = 'title' | 'game' | 'shop' | 'pause' | 'over';

/** Alle Menüs und Anzeigen als HTML über dem Spielfeld. Bedienbar mit jedem Controller, Tastatur und Maus. */
export class Ui {
  private cursor: number[] = [];
  private shopHtml: string[] = [];
  private hudParts: { hp: HTMLElement; hpText: HTMLElement; money: HTMLElement; cells: HTMLElement[]; cds: HTMLElement[]; root: HTMLElement }[] = [];
  private hudKey = '';
  private bannerTimer = 0;
  menuIndex = 0;
  sound: (k: 'move' | 'ok' | 'no') => void = () => {};

  show(s: Screen): void {
    document.body.dataset.screen = s;
    this.menuIndex = 0;
  }

  // ── Lobby ────────────────────────────────────────────────────────

  lobby(joined: readonly Device[], devices: readonly Device[], best: number): void {
    const slots = [0, 1, 2, 3].map((i) => {
      const d = joined[i];
      return d
        ? `<div class="slot on" style="--c:${PLAYER_CSS[i]}"><b>Spieler ${i + 1}</b><span>${d.name}</span><small>${key(d.labels[2])} verlassen</small></div>`
        : `<div class="slot"><b>Frei</b><span>${key('A')} auf dem Controller<br>${key('J')} oder ${key('Num 1')} auf der Tastatur</span></div>`;
    }).join('');
    const pads = devices.filter((d) => d.id.startsWith('pad') && d.connected).length;
    this.set('slots', slots);
    this.set('padinfo', pads ? `${pads} Controller erkannt` : 'Controller? Einmal eine Taste drücken, dann erkennt ihn der Browser.');
    this.set('best', best ? `Bestleistung: Welle ${best}` : '');
    ($('startBtn') as HTMLButtonElement).disabled = joined.length === 0;
  }

  private set(id: string, html: string): void {
    const e = $(id);
    if (e.dataset.html === html) return;
    e.dataset.html = html;
    e.innerHTML = html;
  }

  // ── Anzeige im Spiel ─────────────────────────────────────────────

  hud(sim: Sim, devices: readonly Device[]): void {
    const k = sim.players.map((p) => `${p.weapons.map((w) => w.id + w.tier)}|${p.abilities.map((a) => a.id + a.tier)}`).join(';') + devices.map((d) => d.id);
    if (k !== this.hudKey) {
      this.hudKey = k;
      $('players').innerHTML = sim.players.map((p, i) => {
        const l = devices[i]?.labels ?? ['', '', '', ''];
        const cell = (icon: string, name: string, tier: number, lab: string) => `<div class="cell"><i class="cd"></i><em>${icon}</em><span>${name}${tier > 1 ? ` ${roman(tier)}` : ''}</span>${key(lab)}</div>`;
        return `<div class="pl" style="--c:${PLAYER_CSS[i]}"><div class="top"><b>S${i + 1}</b><div class="bar"><i></i><span></span></div><u></u></div><div class="cells">${
          p.weapons.map((w, n) => cell(kindIcon(w.id), weapon(w.id).name, w.tier, l[n]!)).join('')}${
          p.abilities.map((a, n) => cell(ABILITIES[a.id].icon, ABILITIES[a.id].name, a.tier, l[n + 2]!)).join('')}</div></div>`;
      }).join('');
      this.hudParts = [...$('players').children].map((r) => ({
        root: r as HTMLElement, hp: r.querySelector('.bar i')!, hpText: r.querySelector('.bar span')!, money: r.querySelector('u')!,
        cells: [...r.querySelectorAll<HTMLElement>('.cell')], cds: [...r.querySelectorAll<HTMLElement>('.cd')],
      }));
    }
    sim.players.forEach((p, i) => {
      const h = this.hudParts[i]!;
      h.root.classList.toggle('dead', !p.alive);
      h.root.classList.toggle('low', p.alive && p.hp < p.stats.maxHp * 0.3);
      h.hp.style.transform = `scaleX(${Math.max(0, p.hp / p.stats.maxHp)})`;
      text(h.hpText, p.alive ? `${Math.ceil(p.hp)} / ${Math.round(p.stats.maxHp)}` : 'Gefallen, zurück nach der Welle');
      text(h.money, `${Math.floor(p.money)} 🪙`);
      p.abilities.forEach((a, n) => { h.cds[n + 2]!.style.transform = `scaleY(${p.abilityCd[n]! / abilityCooldown(a.id, a.tier, p.stats.cooldown)})`; });
      h.cells.forEach((c, n) => c.classList.toggle('act', n === p.active));
    });
    text($('wave'), `Welle ${sim.wave}`);
    text($('left'), sim.phase === 'cleared' ? 'Geschafft!' : `${sim.remaining} übrig`);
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

  openShop(sim: Sim): void {
    this.cursor = sim.players.map(() => 1);
    this.shopHtml = [];
    $('shopCols').innerHTML = sim.players.map((_, i) => `<section class="col" data-p="${i}" style="--c:${PLAYER_CSS[i]}"></section>`).join('');
    $('shopCols').dataset.n = String(sim.players.length);
    text($('shopTitle'), `Welle ${sim.wave} überstanden`);
    text($('shopSub'), isBossWave(sim.wave + 1) ? 'Als Nächstes: Der Kasten. Rüste dich gut.' : `Als Nächstes: Welle ${sim.wave + 1}`);
  }

  /** Zeilen: 0-4 Angebote, 5 neu würfeln, 6 bereit */
  shopInput(sim: Sim, pid: number, m: MenuInput): void {
    const p = sim.players[pid]!;
    if (p.ready) {
      if (m.back || m.confirm) { sim.setReady(pid, false); this.sound('move'); }
      return;
    }
    const last = p.offers.length + 1;
    let c = this.cursor[pid]!;
    if (m.up) c = c === 0 ? last : c - 1;
    if (m.down) c = c === last ? 0 : c + 1;
    if (c !== this.cursor[pid]) { this.cursor[pid] = c; this.sound('move'); }
    if (m.confirm) this.act(sim, pid, c, 0);
    else if (m.alt) this.act(sim, pid, c, 1);
    else if (m.extra) sim.reroll(pid);
    else if (m.back) this.cursor[pid] = last;
  }

  private act(sim: Sim, pid: number, row: number, slot: 0 | 1): void {
    const n = sim.players[pid]!.offers.length;
    if (row < n) sim.buy(pid, row, slot);
    else if (row === n) sim.reroll(pid);
    else { this.sound('ok'); sim.setReady(pid, true); }
  }

  shopClick(sim: Sim, target: HTMLElement): void {
    const row = target.closest<HTMLElement>('[data-row]'), col = target.closest<HTMLElement>('[data-p]');
    if (!row || !col) return;
    const pid = Number(col.dataset.p), r = Number(row.dataset.row);
    if (sim.players[pid]!.ready) { sim.setReady(pid, false); return; }
    this.cursor[pid] = r;
    const slot = target.closest<HTMLElement>('[data-slot]')?.dataset.slot;
    const o = sim.players[pid]!.offers[r];
    // Neue Waffen und Fähigkeiten brauchen eine Platzwahl, der erste Klick wählt nur aus
    if (o && needsSlot(o, sim.players[pid]!) && slot === undefined) return;
    this.act(sim, pid, r, slot === '1' ? 1 : 0);
  }

  shop(sim: Sim, devices: readonly Device[]): void {
    sim.players.forEach((p, i) => {
      const html = this.column(sim, p, devices[i]?.labels ?? ['', '', '', ''], this.cursor[i]!);
      if (html === this.shopHtml[i]) return;
      this.shopHtml[i] = html;
      const el = $('shopCols').children[i] as HTMLElement;
      el.innerHTML = html;
      el.classList.toggle('ready', p.ready);
      el.querySelector('.cur')?.scrollIntoView({ block: 'nearest' });
    });
  }

  private column(sim: Sim, p: Player, l: readonly string[], cur: number): string {
    const n = p.offers.length, cls = (r: number, extra = '') => `row ${extra} ${r === cur && !p.ready ? 'cur' : ''}`;
    const load = p.weapons.map((w, i) => `<div>${key(l[i]!)}<em>${kindIcon(w.id)}</em>${weapon(w.id).name} ${roman(w.tier)}</div>`).join('')
      + p.abilities.map((a, i) => `<div>${key(l[i + 2]!)}<em>${ABILITIES[a.id].icon}</em>${ABILITIES[a.id].name} ${roman(a.tier)}</div>`).join('');
    const stats = (Object.keys(STAT_LABEL) as (keyof Stats)[]).filter((k) => k !== 'maxHp' && p.stats[k] !== 0)
      .map((k) => `<span class="${p.stats[k] < 0 ? 'neg' : ''}">${STAT_LABEL[k]} <b>${sign(k, p.stats[k])}</b></span>`).join('');
    const items = Object.entries(p.items).map(([id, c]) => `<i title="${ITEMS[id as keyof typeof ITEMS].name}">${ITEMS[id as keyof typeof ITEMS].icon}${c! > 1 ? `<sub>${c}</sub>` : ''}</i>`).join('');
    return `<header><b>Spieler ${p.id + 1}</b><strong>${Math.floor(p.money)} 🪙</strong></header>
      <div class="hp"><i style="transform:scaleX(${p.hp / p.stats.maxHp})"></i><span>${Math.ceil(p.hp)} / ${Math.round(p.stats.maxHp)} Leben</span></div>
      <div class="load">${load}</div>
      ${p.offers.map((o, r) => this.offer(o, p, r, l, cls(r, `r${o.kind === 'medkit' ? 0 : o.rarity} ${o.sold ? 'sold' : ''} ${o.price > p.money ? 'poor' : ''}`), r === cur && !p.ready)).join('')}
      <div class="foot"><div class="${cls(n, `btn ${sim.rerollPrice(p) > p.money ? 'poor' : ''}`)}" data-row="${n}">${key(l[3]!)} Neu würfeln <b>${sim.rerollPrice(p)} 🪙</b></div>
      <div class="${cls(n + 1, 'btn go')}" data-row="${n + 1}">${p.ready ? 'Warte auf die anderen …' : 'Bereit'}</div></div>
      <div class="items">${items}</div><div class="stats">${stats}</div>`;
  }

  private offer(o: Offer, p: Player, r: number, l: readonly string[], cls: string, sel: boolean): string {
    let icon = '⛑️', name = 'Verbandskasten', tag = 'Leben', desc = 'Heilt 35 % deines Lebens.', hint = `${key(l[0]!)} kaufen`;
    if (o.kind === 'item') {
      const d = ITEMS[o.id];
      icon = d.icon; name = d.name; tag = RARITY_LABEL[o.rarity];
      desc = (Object.entries(d.mods) as [keyof Stats, number][]).map(([k, v]) => `<span class="${v < 0 ? 'neg' : 'pos'}">${sign(k, v)} ${STAT_LABEL[k]}</span>`).join(', ');
    } else if (o.kind === 'weapon') {
      const d = weapon(o.id), own = p.weapons.find((w) => w.id === o.id), t = own ? own.tier + 1 : 1;
      icon = kindIcon(o.id); name = `${d.name}${own ? ` ${roman(Math.min(MAX_WEAPON_TIER, t))}` : ''}`;
      tag = `${d.kind === 'melee' ? 'Nahkampf' : 'Fernkampf'} · ${RARITY_LABEL[o.rarity]}`;
      const dmg = d.damage * weaponTierFactor(t);
      desc = `${own ? '<span class="pos">Aufwertung.</span> ' : ''}${d.desc} <span class="dim">${Math.round(dmg)}${(d.pellets ?? 1) > 1 ? `×${d.pellets}` : ''} Schaden, ${(1 / d.cooldown).toFixed(1).replace('.', ',')}/s</span>`;
    } else if (o.kind === 'ability') {
      const d = ABILITIES[o.id], own = p.abilities.find((a) => a.id === o.id), t = Math.min(MAX_ABILITY_TIER, own ? own.tier + 1 : 1);
      icon = d.icon; name = `${d.name}${own ? ` ${roman(t)}` : ''}`; tag = `Fähigkeit · ${RARITY_LABEL[o.rarity]}`;
      desc = `${own ? '<span class="pos">Aufwertung.</span> ' : ''}${d.desc} <span class="dim">${Math.round(abilityCooldown(o.id, t, p.stats.cooldown))} s Abklingzeit</span>`;
    }
    if (needsSlot(o, p)) {
      const cur = o.kind === 'weapon' ? p.weapons.map((w) => weapon(w.id).name) : p.abilities.map((a) => ABILITIES[a.id].name);
      hint = cur.map((c, i) => `<button data-slot="${i}">${key(l[i]!)} statt ${c}</button>`).join('');
    }
    return `<div class="${cls}" data-row="${r}"><em>${icon}</em><div><b>${name}</b><small>${tag}</small><p>${desc}</p>${sel && !o.sold ? `<div class="hint">${hint}</div>` : ''}</div><strong>${o.sold ? 'Gekauft' : `${o.price} 🪙`}</strong></div>`;
  }

  // ── Pause und Ende ───────────────────────────────────────────────

  list(id: 'pauseList' | 'overList', entries: readonly string[]): void {
    this.set(id, entries.map((e, i) => `<button class="${i === this.menuIndex ? 'cur' : ''}" data-i="${i}">${e}</button>`).join(''));
  }

  over(sim: Sim, record: boolean): void {
    $('overText').innerHTML = `<h2>Überrannt</h2><p>${record ? 'Neue Bestleistung: ' : ''}Welle ${sim.wave} nach ${Math.floor(sim.time / 60)}:${String(Math.floor(sim.time % 60)).padStart(2, '0')} Minuten Kampf</p><table><tr><th></th><th>Kills</th><th>Schaden</th></tr>${
      sim.players.map((p, i) => `<tr style="--c:${PLAYER_CSS[i]}"><td><b>Spieler ${i + 1}</b></td><td>${p.kills}</td><td>${Math.round(p.damage).toLocaleString('de-DE')}</td></tr>`).join('')}</table>`;
  }
}

function needsSlot(o: Offer, p: Player): boolean {
  return (o.kind === 'weapon' && !p.weapons.some((w) => w.id === o.id)) || (o.kind === 'ability' && !p.abilities.some((a) => a.id === o.id));
}
function text(e: HTMLElement, s: string): void {
  if (e.textContent !== s) e.textContent = s;
}
