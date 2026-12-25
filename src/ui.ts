import { DEFAULTS, LAYOUT_IDS, actionsOf, type Action, type LayoutId, type Layouts } from './controls';
import { t } from './i18n';
import { keyLabel, type Device, type Labels } from './input';
import { byId, clock, fill, key, keys, kindIcon, name, num, roman, supply, fullSupply, text } from './markup';
import { CODE_LENGTH, type Seat } from './net/protocol';
import { PLAYER_CSS } from './render/renderer';
import { Shop } from './shop';
import { ABILITIES, CHARACTERS, FEEDS, LOW_AMMO, PASSIVES, abilityCooldown, reviveSeconds, stockOf, weapon, type AbilityId, type CharacterId } from './sim/content';
import { abilityStock, abilityWait, akimbo, reloadOf, type Player, type Sim } from './sim/sim';

const $ = byId;
/** Abilities that last a while, with the seconds that are left of them */
const LASTING: Partial<Record<AbilityId, (p: Player) => number>> = { vanish: (p) => p.vanish, ram: (p) => p.ram, rage: (p) => p.rage, storm: (p) => p.storm, defib: (p) => (p.mend > 0 ? reviveSeconds(p.abilities[1].tier) - p.mend : 0) };
/** Without a medic the fallen have to wait for the end of the wave */
function downText(sim: Sim, p: Player): string {
  if (sim.players.some((o) => o.alive && o.team === p.team && o.abilities[1].id === 'defib')) return t.hud.downMedic;
  return sim.lab ? t.lab.down : t.hud.down;
}
const timeLeft = (s: number) => (s > 0 ? t.hud.seconds(s.toLocaleString(t.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })) : '');

/** Who sits there, what they start with and what they are good and bad at. Own seats get arrows to change it. */
function profile(id: CharacterId, seat: number, own: boolean): string {
  const c = CHARACTERS[id], text = t.characters[id];
  const arrow = (step: number, label: string) => (own ? `<button tabindex="-1" data-seat="${seat}" data-step="${step}">${label}</button>` : '');
  const gear = c.weapons.map((w) => `${kindIcon(w)} ${t.weapons[w].name}`);
  const kit = c.abilities.map((a, n) => `<span><i>${n ? t.actions.ability2 : t.actions.ability1}</i>${ABILITIES[a].icon} ${t.abilities[a].name}</span>`);
  const passive = t.passives[c.passive];
  return `<div class="who">${arrow(-1, '◀')}<em>${c.icon}</em>${arrow(1, '▶')}</div><strong>${text.name}</strong><p>${text.desc}</p>
    <div class="gear">${gear.map((g) => `<span>${g}</span>`).join('')}</div>
    <div class="kit">${kit.join('')}</div>
    <div class="passive"><b>${PASSIVES[c.passive].icon} ${passive.name}</b> ${passive.desc}</div>
    <ul>${text.plus.map((s) => `<li class="pos">+ ${s}</li>`).join('')}${text.minus.map((s) => `<li class="neg">− ${s}</li>`).join('')}</ul>`;
}

export type Screen = 'title' | 'setup' | 'code' | 'connecting' | 'lobby' | 'game' | 'shop' | 'pause' | 'settings' | 'graphics' | 'controls' | 'over';

/** A player at this screen and the device that controls it */
export interface LocalPlayer { pid: number; device: Device }

/** All menus and displays as HTML above the playing field. Works with every controller, keyboard and mouse. */
export class Ui {
  private hudParts = new Map<number, { hp: HTMLElement; hpText: HTMLElement; money: HTMLElement | null; cells: HTMLElement[]; cds: HTMLElement[]; ammo: HTMLElement[]; names: HTMLElement[]; reloads: HTMLElement[]; root: HTMLElement }>();
  private hudKey = '';
  private bannerTimer = 0;
  menuIndex = 0;
  sound: (k: 'move' | 'ok' | 'no') => void = () => {};
  readonly shop = new Shop((k) => this.sound(k));

  show(s: Screen): void {
    document.body.dataset.screen = s;
    this.menuIndex = 0;
  }

  /** Forget cached HTML after a change of language */
  refresh(): void {
    this.hudKey = '';
    this.shop.refresh();
  }

  private set(id: string, html: string): void {
    fill($(id), html);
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
    this.set('slots', [0, 1, 2, 3].map((i) => {
      const d = joined[i];
      return d
        ? `<div class="slot on" style="--c:${PLAYER_CSS[i]}"><b>${t.hud.player(i + 1)}</b><span>${d.name}</span>${profile(chars[i]!, i, true)}<small>${key(d.menuLabels[2])} ${t.title.leave}</small></div>`
        : `<div class="slot"><b>${t.title.free}</b><span>${t.title.joinHint(key('A'), ...(['kb1', 'kb2'] as const).map((id) => key(devices.find((x) => x.id === id)!.menuLabels[0])) as [string, string])}<br>${t.title.joinMouse}</span></div>`;
    }).join(''));
    const pads = devices.filter((d) => d.id.startsWith('pad') && d.connected).length;
    text($('padinfo'), pads ? t.title.pads(pads) : t.title.noPads);
    text($('best'), best ? t.title.best(best) : '');
    this.list('titleList', entries);
    this.keysTable(layouts);
  }

  private keysTable(layouts: Layouts): void {
    const buttons: Action[] = ['primary', 'secondary', 'ability1', 'ability2', 'reload'];
    const aim: Record<LayoutId, string> = { pad: t.keys.rightStick, kbm: t.keys.mouse, kb2: t.keys.facing, kb1: keys((['aimUp', 'aimLeft', 'aimDown', 'aimRight'] as const).map((a) => layouts.kb1[a]![0]!)) };
    const pause: Record<LayoutId, string> = { pad: 'Start', kbm: 'Esc', kb1: 'Esc', kb2: 'Num Enter' };
    const cells = (tag: string, all: string[]) => `<tr>${all.map((c) => `<${tag}>${c}</${tag}>`).join('')}</tr>`;
    this.set('keysTable', cells('th', ['', t.keys.move, t.keys.aim, ...buttons.map((a) => t.actions[a]), t.keys.pause]) + LAYOUT_IDS.map((id) => {
      const l = layouts[id], move = l.up ? keys([l.up, l.left!, l.down!, l.right!].map((k) => k[0]!)) : t.keys.leftStick;
      return cells('td', [layoutName(id), move, aim[id], ...buttons.map((a) => key(keyLabel(l[a]![0]!))), key(pause[id])]);
    }).join(''));
  }

  setup(entries: readonly string[]): void {
    this.list('setupList', entries);
  }

  code(letters: string, cursor: number): void {
    this.set('codeBoxes', Array.from({ length: CODE_LENGTH }, (_, i) => `<i class="${i === cursor ? 'cur' : ''}">${letters[i] ?? ''}</i>`).join(''));
  }

  /** summary: the settings as text, for those who cannot change them */
  lobby(code: string, seats: readonly Seat[], chars: readonly CharacterId[], locals: readonly LocalPlayer[], entries: readonly string[], summary: string): void {
    text($('lobbyCode'), code);
    text($('lobbySettings'), summary);
    this.set('lobbySeats', seats.slice(0, 4).map((s, i) => {
      if (s === 'bot') return `<div class="slot on" style="--c:${PLAYER_CSS[i]}"><b>${t.hud.player(i + 1)}</b><span>${t.hud.bot}</span></div>`;
      if (s === 'empty') return `<div class="slot"><b>${t.title.free}</b><span>${t.online.addHint(key('A'))}</span></div>`;
      const d = locals.find((l) => l.pid === i)?.device;
      return `<div class="slot on" style="--c:${PLAYER_CSS[i]}"><b>${t.hud.player(i + 1)}</b><span>${s === 'here' ? t.online.here : s === 'away' ? t.online.away : t.online.remote}</span>${profile(chars[i]!, i, !!d)}${d ? `<small>${d.name}</small>` : ''}</div>`;
    }).join(''));
    this.list('lobbyList', entries);
  }

  // ── HUD ──────────────────────────────────────────────────────────

  hud(sim: Sim, locals: readonly LocalPlayer[], bots: ReadonlySet<number>): void {
    const title = (name: string, tier: number) => `${name}${tier > 1 ? ` ${roman(tier)}` : ''}`;
    const labels = new Map<number, Labels>(locals.map((l) => [l.pid, l.device.labels]));
    // Own players first. Opponents of the lab have no panel.
    const list = sim.players.filter((p) => !p.gone && !p.team).sort((a, b) => Number(labels.has(b.id)) - Number(labels.has(a.id)) || a.id - b.id);
    const k = list.map((p) => (labels.has(p.id) ? `${p.id}${labels.get(p.id)}${p.weapons.map((w) => w.id + w.tier)}${p.abilities.map((a) => a.id + a.tier)}` : `${p.id}${bots.has(p.id)}${p.cpu}`)).join(';');
    if (k !== this.hudKey) {
      this.hudKey = k;
      $('players').innerHTML = list.map((p) => {
        const l = labels.get(p.id), bar = '<div class="bar"><i></i><span></span></div>';
        if (!l) return `<div class="pl far" style="--c:${PLAYER_CSS[p.id]}"><div class="top"><b>${t.hud.short(p.id + 1)}</b>${bar}</div>${bots.has(p.id) || p.cpu ? `<small>${p.cpu ? `${t.hud.bot} · ${t.setup.skills[p.cpu]}` : t.hud.bot}</small>` : ''}</div>`;
        const cell = (icon: string, name: string, tier: number, lab: string, extra = '') => `<div class="cell"><i class="cd"></i><em>${icon}</em><span>${title(name, tier)}</span>${extra}${key(lab)}</div>`;
        return `<div class="pl" style="--c:${PLAYER_CSS[p.id]}"><div class="top"><b>${t.hud.short(p.id + 1)}</b>${bar}<u></u></div><div class="cells">${
          p.weapons.map((w, n) => cell(kindIcon(w.id), t.weapons[w.id].name, w.tier, l[n]!, '<b class="ammo"></b><i class="rl"></i>')).join('')}${
          p.abilities.map((a, n) => cell(ABILITIES[a.id].icon, t.abilities[a.id].name, a.tier, l[n + 2]!, '<b class="left"></b>')).join('')}</div></div>`;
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
      text(h.hpText, p.alive ? `${Math.ceil(p.hp)} / ${Math.round(p.stats.maxHp)}` : h.money ? downText(sim, p) : '✖');
      if (!h.money) continue;
      text(h.money, `${Math.floor(p.money)} 🪙`);
      p.abilities.forEach((a, n) => {
        h.cds[n + 2]!.style.transform = `scaleY(${Math.min(1, abilityWait(p, n as 0 | 1) / abilityCooldown(a.id, a.tier, p.stats.cooldown))})`;
        text(h.cells[n + 2]!.querySelector<HTMLElement>('.left')!, stockOf(a.id, a.tier) > 1 ? `${abilityStock(p, n as 0 | 1)}/${stockOf(a.id, a.tier)}` : timeLeft(LASTING[a.id]?.(p) ?? 0));
      });
      h.cells.forEach((c, n) => c.classList.toggle('act', n === p.active || (n < 2 && akimbo(p))));
      p.weapons.forEach((w, n) => {
        const d = weapon(w.id), endless = p.stats.endless > 0, left = p.ammo[n]!;
        const reload = reloadOf(p, n as 0 | 1), busy = !!d.feed && reload > 0;
        text(h.ammo[n]!, !d.feed ? '' : `${FEEDS[d.feed].icon} ${endless ? '∞' : t.feeds[d.feed].gauge(supply(d, left), fullSupply(d))}`);
        text(h.names[n]!, busy ? t.feeds[d.feed!].reloading : title(t.weapons[w.id].name, w.tier));
        h.cells[n]!.classList.toggle('scarce', !!d.feed && !endless && left <= d.capacity! * LOW_AMMO);
        // Single rounds fill the bar in steps, everything else in one long go
        const done = !busy ? 0 : FEEDS[d.feed!].single ? left / d.capacity! : 1 - reload / d.reload!;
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

  // ── Pause and game over ──────────────────────────────────────────

  pause(online: boolean, entries: readonly string[]): void {
    text($('pauseTitle'), online ? t.menu.menu : t.menu.pause);
    text($('pauseSub'), online ? t.online.keepsRunning : '');
    this.list('pauseList', entries);
  }

  settings(entries: readonly string[], pads: number): void {
    text($('settingsNote'), pads ? '' : t.title.noPads);
    this.list('settingsList', entries);
  }

  graphics(entries: readonly string[]): void {
    this.list('graphicsList', entries);
  }

  /** The keys of one layout. asking: the action that waits for its new key */
  controls(id: LayoutId, layouts: Layouts, asking: Action | null, before: string, after: readonly string[]): void {
    const rows = actionsOf(DEFAULTS[id]).map((a) => `<span>${t.actions[a]}</span><span>${a === asking ? `<em>${id === 'pad' ? t.settings.pressPad : t.settings.press}</em>` : keys(layouts[id][a]!)}</span>`);
    this.list('controlsList', [before, ...rows, ...after]);
    if (this.shownRow === this.menuIndex) return;
    this.shownRow = this.menuIndex;
    $('controlsList').children[this.menuIndex]?.scrollIntoView({ block: 'nearest' });
  }
  private shownRow = -1;

  over(sim: Sim, record: boolean, entries: readonly string[]): void {
    const summary = t.over.summary(sim.wave, clock(sim.time));
    this.set('overText', `<h2>${t.over.title}</h2><p>${record ? t.over.record + summary : summary[0]!.toUpperCase() + summary.slice(1)}</p><table><tr><th></th><th>${t.over.kills}</th><th>${t.over.damage}</th></tr>${
      sim.players.filter((p) => !p.gone && !p.team).map((p) => `<tr style="--c:${PLAYER_CSS[p.id]}"><td><b>${name(p)}</b></td><td>${p.kills}</td><td>${num(p.damage, 0)}</td></tr>`).join('')}</table>`);
    this.list('overList', entries);
  }
}

export const layoutName = (id: LayoutId): string => (id === 'pad' ? t.keys.controller : t.devices[id]);
