import { ARROWS, DEFAULTS, PAGE_KEYS, actionsOf, allowed, menuKeys, type Action, type Layout, type LayoutId, type Layouts } from './controls';
import { t } from './i18n';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_ALL, BTN_PRIMARY, BTN_RELOAD, BTN_SECONDARY, type PlayerInput } from './sim/sim';

/** Labels of the four action buttons: primary weapon, secondary weapon, ability 1, ability 2 */
export type Labels = readonly [string, string, string, string];

export interface MenuInput {
  up: boolean; down: boolean; left: boolean; right: boolean;
  confirm: boolean; alt: boolean; back: boolean; extra: boolean; start: boolean;
  /** Enter on a keyboard. Also counts as start, screens that need it for something else check it first. */
  enter: boolean;
  /** Turns the pages of the shop */
  page: boolean;
  /** Asks for a seat on the title screen and in the lobby */
  join: boolean;
}

/** Only for menus, above the buttons of the simulation */
const START = 32, ENTER = 64, SEAT = 128, PAGE = 256;

export abstract class Device {
  abstract readonly id: string;
  abstract get name(): string;
  abstract readonly labels: Labels;
  /** Labels of the same four actions in menus */
  get menuLabels(): Labels { return this.labels; }
  /** Name of the key that turns the pages of the shop */
  abstract get pageLabel(): string;
  /** Name of the enter key, null on controllers */
  readonly enterLabel: string | null = null;
  protected mx = 0;
  protected my = 0;
  /** Aim, 0/0 = not aiming */
  protected ax = 0;
  protected ay = 0;
  protected buttons = 0;
  /** Keeps short taps between two simulation steps from getting lost */
  private latch = 0;
  private menuPrev = 0;
  private dirPrev = '';
  private dirNext = 0;
  connected = true;

  protected abstract read(): void;

  poll(): void {
    this.read();
    this.latch |= this.buttons;
  }

  /** The player aims by hand right now */
  /** Direction in menus. The right stick moves through them, too. */
  protected get menuMove(): readonly [number, number] { return Math.hypot(this.mx, this.my) < 0.5 ? [this.ax, this.ay] : [this.mx, this.my]; }
  /** Buttons that count in menus */
  protected get menuButtons(): number { return this.buttons; }
  /** The button that asks for a seat */
  protected readonly joinButton: number = BTN_PRIMARY;

  consume(): PlayerInput {
    const b = this.latch;
    this.latch = this.buttons;
    const f: PlayerInput = { mx: this.mx, my: this.my, buttons: b & BTN_ALL };
    if (this.ax || this.ay) { f.ax = this.ax; f.ay = this.ay; }
    return f;
  }

  /** Call once per frame: returns new button presses only, directions repeat when held. */
  menu(now: number): MenuInput {
    const hit = this.menuButtons & ~this.menuPrev;
    this.menuPrev = this.menuButtons;
    this.latch = this.buttons;
    this.startPrev = !!(this.buttons & START);
    const [x, y] = this.menuMove;
    const dir = Math.hypot(x, y) < 0.5 ? '' : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'r' : 'l') : y > 0 ? 'd' : 'u';
    let fire = '';
    if (dir !== this.dirPrev) { fire = dir; this.dirNext = now + 380; } else if (dir && now >= this.dirNext) { fire = dir; this.dirNext = now + 130; }
    this.dirPrev = dir;
    return {
      up: fire === 'u', down: fire === 'd', left: fire === 'l', right: fire === 'r',
      confirm: !!(hit & BTN_PRIMARY), alt: !!(hit & BTN_SECONDARY), back: !!(hit & BTN_ABILITY1), extra: !!(hit & BTN_ABILITY2), start: !!(hit & START), enter: !!(hit & ENTER), page: !!(hit & PAGE), join: !!(hit & this.joinButton),
    };
  }

  private startPrev = false;
  /** New press of Start/Esc during the game */
  startPressed(): boolean {
    const on = !!(this.buttons & START), hit = on && !this.startPrev;
    this.startPrev = on;
    // The menu must not see the same press again
    if (hit) this.menuPrev = this.menuButtons;
    return hit;
  }

  rumble(_strength: number, _ms: number): void {}
}

const held = new Set<string>();
const tapped = new Set<string>();
const on = (k: string) => held.has(k) || tapped.has(k);
/** Names of the mouse buttons by their number in the browser */
const MOUSE_BUTTONS = ['MouseLeft', 'MouseMiddle', 'MouseRight'] as const;
const SEAT_CLICK = 'SeatClick';
/** Position in the window, null until the mouse has moved for the first time */
let mouse: { x: number; y: number } | null = null;

/** The four buttons of the simulation that also work in menus, in the order of the labels */
const BUTTONS = [['primary', BTN_PRIMARY], ['secondary', BTN_SECONDARY], ['ability1', BTN_ABILITY1], ['ability2', BTN_ABILITY2]] as const;

/** What is printed on the keys of this keyboard, e.g. Y for KeyZ on a German one */
const printed = new Map<string, string>();
function learn(code: string, key: string): void {
  const name = key.toUpperCase();
  if (!code.startsWith('Numpad') && key.trim().length === 1) printed.set(code, name.length === 1 ? name : key);
}
const SYMBOLS: Record<string, string> = {
  ArrowUp: '↑', ArrowLeft: '←', ArrowDown: '↓', ArrowRight: '→', NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadMultiply: 'Num ×', NumpadDivide: 'Num ÷', NumpadDecimal: 'Num ,',
};
/** Name of a key, mouse button or controller button */
export function keyLabel(key: string): string {
  const named = (t.keyNames as Record<string, string>)[key] ?? SYMBOLS[key] ?? printed.get(key);
  return named ?? key.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
}

class Keyboard extends Device {
  private diagX = 0;
  private diagY = 0;
  private diagT = 0;
  private aimT = -1e9;
  private aimDiagT = -1e9;
  private move: readonly [number, number] = [0, 0];
  private menuBits = 0;
  /** Keys that move through menus and press buttons there. Worked out again when the layout changes. */
  private menuMap: { of: Layout; keys: Map<Action, string[]> } | null = null;
  /** Off while the aiming keys belong to somebody else */
  aimKeys = true;
  /** The arrow keys move through menus as long as nobody walks with them */
  arrows = true;
  constructor(readonly id: 'kb1' | 'kb2' | 'kbm', private readonly layouts: Layouts, private readonly start: string | null, private readonly enter: string, override readonly enterLabel: string) { super(); }
  private get layout(): Layout { return this.layouts[this.id]; }
  get labels(): Labels { return BUTTONS.map(([a]) => keyLabel(this.layout[a]![0]!)) as unknown as Labels; }
  override get menuLabels(): Labels { return BUTTONS.map(([a]) => keyLabel(this.inMenu(a)[0]!)) as unknown as Labels; }
  get pageLabel(): string { return keyLabel(PAGE_KEYS[this.id]); }
  get name(): string { return t.devices[this.id]; }
  protected override get menuMove(): readonly [number, number] { return this.move; }
  protected override get menuButtons(): number { return this.menuBits; }

  private inMenu(a: Action): string[] {
    if (this.menuMap?.of !== this.layout) this.menuMap = { of: this.layout, keys: new Map(actionsOf(this.layout).map((x) => [x, menuKeys(this.id, this.layout, x)])) };
    return this.menuMap.keys.get(a)!;
  }
  protected read(): void {
    const l = this.layout, walks = (a: Action) => (l[a]?.some((k) => held.has(k)) ? 1 : 0);
    this.mx = walks('right') - walks('left');
    this.my = walks('down') - walks('up');
    if (this.mx && this.my) { this.diagX = this.mx; this.diagY = this.my; this.diagT = performance.now(); }
    this.readAim(performance.now(), this.aimKeys ? walks('aimRight') - walks('aimLeft') : 0, this.aimKeys ? walks('aimDown') - walks('aimUp') : 0);

    const goes = (a: keyof typeof ARROWS) => (this.inMenu(a).some(on) || (this.arrows && on(ARROWS[a])) ? 1 : 0);
    this.move = [goes('right') - goes('left'), goes('down') - goes('up')];
    const extra = (this.start && on(this.start) ? START : 0) | (on(this.enter) ? START | ENTER : 0) | (on(PAGE_KEYS[this.id]) ? PAGE : 0);
    this.buttons = this.menuBits = extra;
    for (const [a, bit] of BUTTONS) {
      if (l[a]!.some(on)) this.buttons |= bit;
      if (this.inMenu(a).some(on)) this.menuBits |= bit;
    }
    if (l.reload!.some(on)) this.buttons |= BTN_RELOAD;
    if (tapped.has(SEAT_CLICK)) this.menuBits |= SEAT;
  }
  /** Without aiming keys the player faces where they walk */
  private readAim(now: number, x: number, y: number): void {
    if (x || y) {
      this.aimT = now;
      if (x && y) this.aimDiagT = now;
      else if (now - this.aimDiagT < 70) return; // same as for walking: hold the diagonal while letting go
      this.ax = x; this.ay = y;
    } else if (!this.aimKeys || now - this.aimT > 200) { this.ax = 0; this.ay = 0; } // keep the aim while changing keys
  }
  override consume(): PlayerInput {
    const f = super.consume();
    if (f.ax !== undefined) return f;
    // Two keys are never released at exactly the same time. Hold the diagonal for a moment,
    // otherwise the aim snaps back to a straight direction.
    if (!(f.mx && f.my) && performance.now() - this.diagT < 70) { f.ax = this.diagX; f.ay = this.diagY; }
    return f;
  }
}

/** Walks like keyboard 1, but the mouse aims and its buttons attack. In menus the mouse clicks on things instead. */
export class KeyboardMouse extends Keyboard {
  /** Where the player stands in the window, the aim goes from there to the mouse */
  origin: { x: number; y: number } | null = null;
  protected override readonly joinButton = SEAT;
  constructor(layouts: Layouts) { super('kbm', layouts, 'Escape', 'Enter', 'Enter'); }
  protected override read(): void {
    const { ax, ay } = this;
    super.read();
    this.ax = ax; this.ay = ay;
    if (!mouse || !this.origin) return;
    const x = mouse.x - this.origin.x, y = mouse.y - this.origin.y, len = Math.hypot(x, y);
    if (len > 6) { this.ax = x / len; this.ay = y / len; } // right on top of the player there is no direction, keep the last one
  }
}

/** Names of the buttons by their number: the standard mapping, and what Linux reports without it */
const PAD_ORDER = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3'];
const PAD_ORDER_RAW = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'Back', 'Start', '', 'L3', 'R3'];
const PLAYSTATION: Record<string, string> = { A: '✕', X: '□', B: '○', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2' };

export class Pad extends Device {
  readonly id: string;
  private symbols: Record<string, string> = {};
  /** Buttons pressed now and at the time before, by name */
  private down = new Set<string>();
  private before = new Set<string>();
  get name(): string { return t.devices.pad(this.index + 1); }
  get labels(): Labels { return BUTTONS.map(([a]) => this.label(this.layouts.pad[a]![0]!)) as unknown as Labels; }
  override get menuLabels(): Labels { return BUTTONS.map(([a]) => this.label(DEFAULTS.pad[a]![0]!)) as unknown as Labels; }
  get pageLabel(): string { return this.label(PAGE_KEYS.pad); }
  protected override get menuButtons(): number { return this.menuBits; }
  private menuBits = 0;
  private label(key: string): string { return this.symbols[key] ?? key; }
  /** A button that was not pressed a moment ago */
  get fresh(): string | null { return [...this.down].find((k) => !this.before.has(k)) ?? null; }
  constructor(readonly index: number, private readonly layouts: Layouts) {
    super();
    this.id = `pad${index}`;
  }
  protected read(): void {
    const p = navigator.getGamepads?.()[this.index];
    this.connected = !!p?.connected;
    this.buttons = this.menuBits = 0; this.mx = 0; this.my = 0; this.ax = 0; this.ay = 0;
    this.before = this.down;
    this.down = new Set();
    if (!p) return;
    if (/054c|playstation|dualshock|dualsense/i.test(p.id)) this.symbols = PLAYSTATION;
    const x = p.axes[0] ?? 0, y = p.axes[1] ?? 0, len = Math.hypot(x, y), dead = 0.22;
    if (len > dead) { const s = Math.min(1, (len - dead) / (0.92 - dead)) / len; this.mx = x * s; this.my = y * s; }
    // Without the standard mapping, Linux reports the triggers as axes 2 and 5 and the right stick as 3 and 4
    const std = p.mapping === 'standard', raw = !std && p.axes.length >= 8;
    const rx = p.axes[std ? 2 : 3] ?? 0, ry = p.axes[std ? 3 : 4] ?? 0, rl = Math.hypot(rx, ry);
    if ((std || raw) && rl > 0.35) { this.ax = rx / rl; this.ay = ry / rl; }
    const on = (i: number) => !!p.buttons[i]?.pressed;
    let dx = (on(15) ? 1 : 0) - (on(14) ? 1 : 0), dy = (on(13) ? 1 : 0) - (on(12) ? 1 : 0);
    // Without the standard mapping, e.g. Firefox on Linux reports the d-pad as axes
    if (raw) { dx = Math.round(p.axes[6]!); dy = Math.round(p.axes[7]!); }
    if (dx || dy) { const l = Math.hypot(dx, dy); this.mx = dx / l; this.my = dy / l; }
    (std ? PAD_ORDER : PAD_ORDER_RAW).forEach((k, i) => { if (k && on(i)) this.down.add(k); });
    if (raw && p.axes[2]! > 0.2) this.down.add('LT');
    if (raw && p.axes[5]! > 0.2) this.down.add('RT');
    const start = (this.down.has('Start') ? START : 0) | (this.down.has(PAGE_KEYS.pad) ? PAGE : 0);
    this.buttons = this.menuBits = start;
    for (const [a, bit] of BUTTONS) {
      if (this.layouts.pad[a]!.some((k) => this.down.has(k))) this.buttons |= bit;
      if (DEFAULTS.pad[a]!.some((k) => this.down.has(k))) this.menuBits |= bit;
    }
    if (this.layouts.pad.reload!.some((k) => this.down.has(k))) this.buttons |= BTN_RELOAD;
  }
  override rumble(strength: number, ms: number): void {
    const p = navigator.getGamepads()[this.index] as (Gamepad & { vibrationActuator?: { playEffect(t: string, o: object): Promise<unknown> } }) | null;
    p?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.7 }).catch(() => {});
  }
}

const binds = (l: Layout, key: string) => Object.values(l).some((keys) => keys.includes(key));
/** Aiming keys give way to a second player anyway */
const withoutAim = ({ aimUp, aimLeft, aimDown, aimRight, ...rest }: Layout): Layout => rest;

export const layoutOf = (d: Device): LayoutId => (d instanceof Keyboard ? d.id : 'pad');

/** Waits for the next key or button to use it for an action. null: cancelled */
interface Question { id: LayoutId; answer: (key: string | null) => void; refuse: (key: string) => void }

export class Inputs {
  private readonly kb1: Keyboard;
  private readonly kb2: Keyboard;
  private readonly kbm: KeyboardMouse;
  readonly devices: Device[];
  /** What a player gets who starts with a click on the menu */
  get clicked(): Device { return this.kbm; }
  onKey: (code: string) => void = () => {};
  private mouseUsed = false;
  private question: Question | null = null;
  /** The press that answered a question does nothing else */
  private answered = false;
  private swallowClick = false;
  private answeredByMouse = -1e9;

  /** layouts is read all the time, so changes in there work right away */
  constructor(private readonly layouts: Layouts) {
    this.kb1 = new Keyboard('kb1', layouts, 'Escape', 'Enter', 'Enter');
    this.kb2 = new Keyboard('kb2', layouts, null, 'NumpadEnter', 'Num Enter');
    this.kbm = new KeyboardMouse(layouts);
    this.devices = [this.kb1, this.kb2, this.kbm];
    const board = (navigator as { keyboard?: { getLayoutMap?(): Promise<Iterable<[string, string]>> } }).keyboard;
    board?.getLayoutMap?.().then((m) => { for (const [code, key] of m) learn(code, key); }).catch(() => {});

    addEventListener('keydown', (e) => {
      if (this.question) {
        e.preventDefault();
        if (e.repeat) return;
        if (!e.shiftKey) learn(e.code, e.key);
        if (e.code === 'Escape') this.reply(null);
        else if (this.question.id !== 'pad') this.reply(e.code);
        return;
      }
      // Typing a game code must not move anybody
      if (e.ctrlKey || e.metaKey || e.target instanceof HTMLInputElement) return;
      // Left Alt attacks, so the other keys of the game work while it is held. Everything else with Alt is a shortcut.
      if (e.altKey && !this.inUse(e.code)) return;
      if (this.inUse(e.code)) e.preventDefault();
      if (e.repeat) return;
      held.add(e.code);
      tapped.add(e.code);
      this.onKey(e.code);
    });
    addEventListener('keyup', (e) => {
      held.delete(e.code);
      if (e.code === 'AltLeft' && this.inUse(e.code)) e.preventDefault(); // or the browser opens its menu
    });
    addEventListener('blur', () => held.clear());
    const track = (e: MouseEvent) => { mouse = { x: e.clientX, y: e.clientY }; };
    addEventListener('mousemove', track);
    addEventListener('mousedown', (e) => {
      track(e);
      this.swallowClick = false;
      const button = MOUSE_BUTTONS[e.button], target = e.target;
      if (this.question?.id === 'kbm') {
        e.preventDefault();
        if (!button) return;
        this.swallowClick = e.button === 0;
        this.answeredByMouse = performance.now();
        this.reply(button);
        return;
      }
      this.cancel(); // a click somewhere else means something else
      if (!button || !(target instanceof Element)) return;
      // The arrows on a slot change the character, they do not ask for a seat
      if (button === 'MouseLeft' && target.closest('.slot') && !target.closest('button')) tapped.add(SEAT_CLICK);
      // Clicks on menus and on the panel of the lab are not shots
      if (!target.closest('#stage')) return;
      if (button === 'MouseMiddle') e.preventDefault(); // no scrolling
      held.add(button);
      tapped.add(button);
    });
    addEventListener('mouseup', (e) => held.delete(MOUSE_BUTTONS[e.button] ?? ''));
    addEventListener('click', (e) => { if (this.swallowClick) { this.swallowClick = false; e.stopImmediatePropagation(); } }, true);
    addEventListener('contextmenu', (e) => {
      const asked = performance.now() - this.answeredByMouse < 1000;
      if ((this.mouseUsed || asked) && !(e.target instanceof HTMLInputElement)) e.preventDefault();
    });
  }

  /** The browser must not react to these keys, e.g. by scrolling */
  private inUse(code: string): boolean {
    return ['Escape', 'Enter', 'NumpadEnter', 'F3', ...Object.values(PAGE_KEYS), ...Object.values(ARROWS)].includes(code) || [this.layouts, DEFAULTS].some((all) => Object.values(all).some((l) => binds(l, code)));
  }

  // ── Changing keys ────────────────────────────────────────────────

  /** Uses the next key or button as the answer. Escape or Start cancels. */
  ask(question: Question): void {
    this.cancel();
    this.question = question;
  }
  cancel(): void {
    if (this.question) this.reply(null);
  }
  /** Menus have to wait */
  get asking(): boolean { return this.question !== null || this.answered; }
  private reply(key: string | null): void {
    const q = this.question!;
    if (key !== null && !allowed(q.id, key)) { q.refuse(key); return; }
    this.question = null;
    this.answered = true;
    q.answer(key);
  }
  /** Somebody else at the same keyboard who already uses this key */
  rival(id: LayoutId, key: string, joined: readonly Device[]): Device | null {
    if (id === 'pad') return null;
    const others = id === 'kb2' ? [this.kb1, this.kbm] : [this.kb2];
    return others.find((d) => joined.includes(d) && binds(withoutAim(this.layouts[d.id]), key)) ?? null;
  }
  /** One of these devices does something with the key */
  binds(joined: readonly Device[], key: string): boolean {
    return joined.some((d) => binds(this.layouts[layoutOf(d)], key));
  }

  // ── Devices ──────────────────────────────────────────────────────

  /** Keyboard 1 with and without the mouse share their keys, so only one of the two can play. */
  twin(d: Device): Device | null {
    return d === this.kb1 ? this.kbm : d === this.kbm ? this.kb1 : null;
  }

  /**
   * The device with this id. A browser reports a controller only after a button press, so one that is not there
   * yet gets its place now and works as soon as it shows up.
   */
  device(id: string): Device | null {
    let found = this.devices.find((d) => d.id === id);
    const pad = /^pad(\d+)$/.exec(id);
    if (!found && pad) this.devices.push((found = new Pad(Number(pad[1]), this.layouts)));
    return found ?? null;
  }

  /** joined: the devices in use. Keyboard 1 aims with its aiming keys as long as nobody walks with them. */
  poll(joined: readonly Device[]): void {
    const second = joined.includes(this.kb2), { aimUp, aimLeft, aimDown, aimRight } = this.layouts.kb1;
    this.kb1.arrows = this.kbm.arrows = !second;
    this.kb1.aimKeys = !second || ![aimUp, aimLeft, aimDown, aimRight].some((keys) => keys!.some((k) => binds(this.layouts.kb2, k)));
    this.answered = false;
    this.mouseUsed = joined.includes(this.kbm);
    document.body.classList.toggle('mouse', this.mouseUsed);
    for (const p of navigator.getGamepads?.() ?? [])
      if (p && !this.devices.some((d) => d instanceof Pad && d.index === p.index)) this.devices.push(new Pad(p.index, this.layouts));
    for (const d of this.devices) d.poll();
    tapped.clear();
    if (!this.question) return;
    const pressed = this.devices.map((d) => (d instanceof Pad ? d.fresh : null)).find((k) => k !== null);
    if (pressed === 'Start') this.reply(null);
    else if (pressed && this.question.id === 'pad') this.reply(pressed);
  }
}
