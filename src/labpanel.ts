/**
 * The panel of the lab at the right side of the screen. Operated with the mouse while the game keeps running.
 * Its buttons never take the keyboard focus, so Space, Enter and the arrow keys stay with the game.
 */
import { t } from './i18n';
import {
  ABILITIES, CHARACTERS, ITEMS, MAX_ABILITY_TIER, MAX_WEAPON_TIER, WEAPONS, ZOMBIES,
  type AbilityId, type CharacterId, type ItemId, type WeaponId,
} from './sim/content';
import {
  addItem, clearEnemies, giveAbility, giveWeapon, labDps, refill, removeItem, resetLab, setCharacter, setEndless, setFrozen, setWave, spawnGroup, type Lab,
} from './sim/lab';
import type { Player, Sim } from './sim/sim';
import type { LocalPlayer } from './ui';

const AMOUNTS = [1, 5, 20, 100];
const roman = (n: number) => ['', 'I', 'II', 'III', 'IV'][n] ?? String(n);
const num = (v: number, digits = 0) => v.toLocaleString(t.locale, { maximumFractionDigits: digits });
const button = (action: string, label: string, value: string | number = '', slot: number | '' = '') =>
  `<button tabindex="-1" data-a="${action}" data-v="${value}" data-s="${slot}">${label}</button>`;

/** What a button refers to: its value as text and as a number, and the slot of the weapon or ability */
interface Target { sim: Sim; lab: Lab; pid: number; p: Player; slot: 0 | 1; id: string; n: number }
interface Action {
  run: (c: Target) => void;
  /** Whether the button is shown as selected */
  on?: (c: Target) => boolean;
}

export class LabPanel {
  /** One entry per kind of button, the key is its data-a */
  private readonly actions: Record<string, Action> = {
    player: { run: (c) => { this.pid = c.n; }, on: (c) => c.n === this.pid },
    character: { run: (c) => setCharacter(c.sim, c.pid, c.id as CharacterId), on: (c) => c.p.char === c.id },
    amount: { run: (c) => { this.amount = c.n; }, on: (c) => c.n === this.amount },
    spawn: { run: (c) => spawnGroup(c.sim, c.pid, c.n, this.amount) },
    wave: { run: (c) => setWave(c.sim, c.sim.wave + c.n) },
    weapon: { run: (c) => giveWeapon(c.sim, c.pid, c.slot, c.id as WeaponId, c.p.weapons[c.slot].tier), on: (c) => c.p.weapons[c.slot].id === c.id },
    weaponTier: { run: (c) => giveWeapon(c.sim, c.pid, c.slot, c.p.weapons[c.slot].id, c.n), on: (c) => c.p.weapons[c.slot].tier === c.n },
    ability: { run: (c) => giveAbility(c.sim, c.pid, c.slot, c.id as AbilityId, c.p.abilities[c.slot].tier), on: (c) => c.p.abilities[c.slot].id === c.id },
    abilityTier: { run: (c) => giveAbility(c.sim, c.pid, c.slot, c.p.abilities[c.slot].id, c.n), on: (c) => c.p.abilities[c.slot].tier === c.n },
    items: { run: () => { this.itemsOpen = !this.itemsOpen; } },
    more: { run: (c) => addItem(c.sim, c.pid, c.id as ItemId) },
    less: { run: (c) => removeItem(c.sim, c.pid, c.id as ItemId) },
    invulnerable: { run: (c) => { c.sim.god = !c.sim.god; }, on: (c) => c.sim.god },
    frozen: { run: (c) => setFrozen(c.sim, !c.lab.frozen), on: (c) => c.lab.frozen },
    endless: { run: (c) => setEndless(c.sim, !c.lab.endless), on: (c) => c.lab.endless },
    unlimited: { run: (c) => { c.lab.unlimited = !c.lab.unlimited; }, on: (c) => c.lab.unlimited },
    refill: { run: (c) => refill(c.sim, c.pid) },
    clear: { run: (c) => clearEnemies(c.sim) },
    reset: { run: (c) => resetLab(c.sim) },
  };
  private sim: Sim | null = null;
  private pid = 0;
  private amount = 5;
  private itemsOpen = false;
  /** What the buttons were built for, they are only rebuilt when this changes */
  private built = '';
  private updated = 0;

  constructor(private readonly root: HTMLElement, private readonly clicked: () => void) {
    // Without this a click would move the focus to the button
    root.addEventListener('mousedown', (e) => { if ((e.target as Element).closest('button')) e.preventDefault(); });
    root.addEventListener('click', (e) => this.click(e.target as Element));
  }

  /** Call once per frame. Without a lab simulation the panel is hidden. */
  update(sim: Sim | null, locals: readonly LocalPlayer[], now: number): void {
    this.sim = sim;
    this.root.hidden = !sim?.lab;
    if (!sim?.lab) return;
    if (!locals.some((l) => l.pid === this.pid)) this.pid = locals[0]?.pid ?? 0;
    const key = `${t.locale} ${locals.map((l) => l.pid)} ${this.itemsOpen}`;
    if (key !== this.built) {
      this.built = key;
      this.root.innerHTML = this.html(locals);
    } else if (now - this.updated < 100) return;
    this.updated = now;
    this.show(sim, sim.players[this.pid]!);
  }

  private html(locals: readonly LocalPlayer[]): string {
    const tiers = (action: string, max: number, slot: number) =>
      `<div class="tiers">${Array.from({ length: max }, (_, i) => button(action, roman(i + 1), i + 1, slot)).join('')}</div>`;
    const stat = (id: string, label: string) => `<span>${label}</span><b data-n="${id}"></b>`;
    const slots = [0, 1];
    return `<div class="numbers">${stat('dps', t.lab.dps)}${stat('total', t.lab.total)}${stat('kills', t.lab.kills)}${stat('killTime', t.lab.killTime)}${stat('alive', t.lab.alive)}</div>
      <small>${t.lab.note}</small>
      ${locals.length > 1 ? `<h3>${t.lab.player}</h3><div class="tiers">${locals.map((l) => button('player', t.hud.short(l.pid + 1), l.pid)).join('')}</div>` : ''}
      <h3>${t.lab.character}</h3>
      <div class="grid">${Object.entries(CHARACTERS).map(([id, c]) => button('character', `${c.icon} ${t.characters[id as CharacterId].name}`, id)).join('')}</div>
      <h3>${t.lab.enemies}</h3>
      <div class="tiers">${AMOUNTS.map((n) => button('amount', `×${n}`, n)).join('')}</div>
      <div class="grid">${ZOMBIES.map((_, i) => button('spawn', t.enemies[i] ?? `#${i}`, i)).join('')}</div>
      <h3>${t.lab.wave}</h3>
      <div class="tiers">${button('wave', '−5', -5)}${button('wave', '−1', -1)}<b data-n="wave"></b>${button('wave', '+1', 1)}${button('wave', '+5', 5)}</div>
      <div class="grid">${button('invulnerable', t.lab.invulnerable)}${button('frozen', t.lab.frozen)}${button('endless', t.lab.endless)}${button('unlimited', t.lab.unlimited)}${button('refill', t.lab.refill)}${button('clear', t.lab.clear)}${button('reset', t.lab.reset)}</div>
      ${slots.map((s) => `<h3>${t.lab.weapon(s + 1)}</h3>${tiers('weaponTier', MAX_WEAPON_TIER, s)}<div class="grid">${
        Object.keys(WEAPONS).map((id) => button('weapon', t.weapons[id as WeaponId].name, id, s)).join('')}</div>`).join('')}
      ${slots.map((s) => `<h3>${t.lab.ability(s + 1)}</h3>${tiers('abilityTier', MAX_ABILITY_TIER, s)}<div class="grid">${
        Object.entries(ABILITIES).map(([id, a]) => button('ability', `${a.icon} ${t.abilities[id as AbilityId].name}`, id, s)).join('')}</div>`).join('')}
      <h3>${button('items', `${this.itemsOpen ? '▾' : '▸'} ${t.lab.items}`)}</h3>
      ${this.itemsOpen ? Object.entries(ITEMS).map(([id, d]) =>
        `<div class="item"><span>${d.icon} ${t.items[id as ItemId]}</span>${button('less', '−', id)}<b data-item="${id}"></b>${button('more', '+', id)}</div>`).join('') : ''}`;
  }

  /** Writes the current state into the existing elements. */
  private show(sim: Sim, p: Player): void {
    const lab = sim.lab!;
    const numbers: Record<string, string> = {
      dps: num(labDps(lab)), total: num(lab.damage), kills: num(lab.kills), alive: num(sim.zn), wave: num(sim.wave),
      killTime: lab.killTime === null ? '–' : t.lab.seconds(num(lab.killTime, 2)),
    };
    for (const e of this.root.querySelectorAll<HTMLElement>('[data-n]')) set(e, numbers[e.dataset.n!]!);
    for (const e of this.root.querySelectorAll<HTMLElement>('[data-item]')) set(e, String(p.items[e.dataset.item as ItemId] ?? 0));
    for (const e of this.root.querySelectorAll<HTMLElement>('button')) {
      const { a, v, s } = e.dataset;
      e.classList.toggle('on', this.actions[a!]?.on?.({ sim, lab, pid: this.pid, p, slot: Number(s) as 0 | 1, id: v!, n: Number(v) }) ?? false);
    }
  }

  private click(target: Element): void {
    const b = target.closest<HTMLElement>('button'), sim = this.sim;
    if (!b || !sim?.lab) return;
    b.blur();
    const { a, v, s } = b.dataset, pid = this.pid;
    this.actions[a!]?.run({ sim, lab: sim.lab, pid, p: sim.players[pid]!, slot: Number(s) as 0 | 1, id: v!, n: Number(v) });
    this.updated = -Infinity; // show the change in the next frame
    this.clicked();
  }
}

function set(e: HTMLElement, s: string): void {
  if (e.textContent !== s) e.textContent = s;
}
