import { ARROWS, DEFAULTS, PAGE_KEYS, actionsOf, allowed, isMouse, menuKeys, type Action, type Layout, type LayoutId, type Layouts } from './controls';
import { t } from './i18n';
import type { SignId } from './icons';
import type { DeviceKind } from './net/protocol';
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

/** Only for menus, above the buttons of the simulation. SEAT is the press that joins: Space or A, whatever the keys have been changed to. */
const START = 32, ENTER = 64, SEAT = 128, PAGE = 256;

/** Held directions repeat in menus: milliseconds until the second time and between the further ones, and how much of a frame counts at most */
const REPEAT = { first: 380, next: 130, frame: 50 };

export abstract class Device {
  abstract readonly id: string;
  abstract readonly kind: DeviceKind;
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
  /** Milliseconds until a held direction counts again, and when that was looked at last */
  private dirWait = 0;
  private dirSeen = 0;
  connected = true;

  protected abstract read(): void;

  poll(): void {
    this.read();
    this.latch |= this.buttons;
  }

  /** Direction in menus. The right stick moves through them, too. */
  protected get menuMove(): readonly [number, number] { return Math.hypot(this.mx, this.my) < 0.5 ? [this.ax, this.ay] : [this.mx, this.my]; }
  /** Buttons that count in menus */
  protected get menuButtons(): number { return this.buttons; }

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
    // Nobody knows what happened during a long frame: it must not turn a short press into a held one
    this.dirWait -= Math.min(REPEAT.frame, now - this.dirSeen);
    this.dirSeen = now;
    if (dir !== this.dirPrev) { fire = dir; this.dirWait = REPEAT.first; } else if (dir && this.dirWait <= 0) { fire = dir; this.dirWait += REPEAT.next; }
    this.dirPrev = dir;
    return {
      up: fire === 'u', down: fire === 'd', left: fire === 'l', right: fire === 'r',
      confirm: !!(hit & BTN_PRIMARY), alt: !!(hit & BTN_SECONDARY), back: !!(hit & BTN_ABILITY1), extra: !!(hit & BTN_ABILITY2), start: !!(hit & START), enter: !!(hit & ENTER), page: !!(hit & PAGE), join: !!(hit & SEAT),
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
/** A click on a free slot, does the same as Space */
const SEAT_CLICK = 'SeatClick';
/** So many pixels without a break and the mouse takes over the aim. A bump on the table is shorter. */
const MOUSE_WAY = 24, MOUSE_BREAK = 250;
interface Point { x: number; y: number }

/** The four buttons of the simulation that also work in menus, in the order of the labels */
const BUTTONS = [['primary', BTN_PRIMARY], ['secondary', BTN_SECONDARY], ['ability1', BTN_ABILITY1], ['ability2', BTN_ABILITY2]] as const;

const AIMING = ['aimUp', 'aimLeft', 'aimDown', 'aimRight'] as const;

/** What is printed on the keys of this keyboard, e.g. Y for KeyZ on a German one */
const printed = new Map<string, string>();
function learn(code: string, key: string): void {
  const name = key.toUpperCase();
  if (!code.startsWith('Numpad') && key.trim().length === 1) printed.set(code, name.length === 1 ? name : key);
}
/** Labels that are drawn instead of written: the arrow keys and the buttons of PlayStation controllers */
export const KEY_SIGNS: Partial<Record<string, SignId>> = {
  ArrowUp: 'up', ArrowLeft: 'left', ArrowDown: 'down', ArrowRight: 'right',
  PsCross: 'ps-cross', PsSquare: 'ps-square', PsCircle: 'ps-circle', PsTriangle: 'ps-triangle',
};
const SYMBOLS: Record<string, string> = {
  NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadMultiply: 'Num ×', NumpadDivide: 'Num ÷', NumpadDecimal: 'Num ,',
};
/** Name of a key, mouse button or controller button. Those in KEY_SIGNS have to go through key() in markup.ts. */
export function keyLabel(key: string): string {
  const named = (t.keyNames as Record<string, string>)[key] ?? SYMBOLS[key] ?? printed.get(key);
  return named ?? key.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
}

/** WASD walks. Arrow keys and mouse both aim, whatever was used last counts. In menus the mouse clicks on things instead. */
export class Keyboard extends Device {
  /** Where the player stands in the window, the aim goes from there to the mouse */
  origin: Point | null = null;
  mouseAims = false;
  private pointer: Point | null = null;
  /** Position on the screen: now, and where the current movement has started */
  private at: Point | null = null;
  private from: Point | null = null;
  private movedAt = -1e9;
  private diagX = 0;
  private diagY = 0;
  private diagT = 0;
  private aimT = -1e9;
  private aimDiagT = -1e9;
  private move: readonly [number, number] = [0, 0];
  private menuBits = 0;
  /** Keys that move through menus and press buttons there. Worked out again when the layout changes. */
  private menuMap: { of: Layout; keys: Map<Action, string[]> } | null = null;
  readonly id = 'kb1'; // from the time of several keyboard players, saved names and runs know it
  readonly kind = 'keyboard';
  override readonly enterLabel = 'Enter';
  constructor(private readonly layouts: Layouts) { super(); }
  private get layout(): Layout { return this.layouts.keyboard; }
  /** Mouse buttons while the mouse aims, otherwise keys */
  get labels(): Labels { return BUTTONS.map(([a]) => keyLabel(this.layout[a]!.find((k) => isMouse(k) === this.mouseAims) ?? this.layout[a]![0]!)) as unknown as Labels; }
  override get menuLabels(): Labels { return BUTTONS.map(([a]) => keyLabel(this.inMenu(a)[0]!)) as unknown as Labels; }
  get pageLabel(): string { return keyLabel(PAGE_KEYS.keyboard); }
  get name(): string { return t.devices.keyboard; }
  protected override get menuMove(): readonly [number, number] { return this.move; }
  protected override get menuButtons(): number { return this.menuBits; }

  private inMenu(a: Action): string[] {
    if (this.menuMap?.of !== this.layout) this.menuMap = { of: this.layout, keys: new Map(actionsOf(this.layout).map((x) => [x, menuKeys('keyboard', this.layout, x)])) };
    return this.menuMap.keys.get(a)!;
  }
  /** The keys aim until the mouse is used, so nobody notices one that is lying around */
  aimByKeys(): void {
    this.mouseAims = false;
    this.from = this.at;
  }
  /** Call for every key pressed */
  pressed(key: string): void {
    if (AIMING.some((a) => this.layout[a]!.includes(key))) this.aimByKeys();
  }
  /** Call for every movement and click. field: on the playing field, not on a menu */
  mouse(e: MouseEvent, field: boolean): void {
    const now = performance.now(), at = { x: e.screenX, y: e.screenY };
    if (!this.from || now - this.movedAt > MOUSE_BREAK) this.from = this.at ?? at;
    this.at = at;
    this.movedAt = now;
    this.pointer = { x: e.clientX, y: e.clientY };
    if (field && (e.type === 'mousedown' || Math.hypot(at.x - this.from.x, at.y - this.from.y) > MOUSE_WAY)) this.mouseAims = true;
  }
  protected read(): void {
    const l = this.layout, walks = (a: Action) => (l[a]?.some((k) => held.has(k)) ? 1 : 0);
    this.mx = walks('right') - walks('left');
    this.my = walks('down') - walks('up');
    if (this.mx && this.my) { this.diagX = this.mx; this.diagY = this.my; this.diagT = performance.now(); }
    this.readAim(performance.now(), walks('aimRight') - walks('aimLeft'), walks('aimDown') - walks('aimUp'));

    const goes = (a: keyof typeof ARROWS) => (this.inMenu(a).some(on) || on(ARROWS[a]) ? 1 : 0);
    this.move = [goes('right') - goes('left'), goes('down') - goes('up')];
    this.buttons = this.menuBits = (on('Escape') ? START : 0) | (on('Enter') ? START | ENTER : 0) | (on(PAGE_KEYS.keyboard) ? PAGE : 0);
    for (const [a, bit] of BUTTONS) {
      if (l[a]!.some(on)) this.buttons |= bit;
      if (this.inMenu(a).some(on)) this.menuBits |= bit;
    }
    if (l.reload!.some(on)) this.buttons |= BTN_RELOAD;
    if (on('Space') || tapped.has(SEAT_CLICK)) this.menuBits |= SEAT;
  }
  private readAim(now: number, x: number, y: number): void {
    if (this.mouseAims) {
      if (!this.pointer || !this.origin) return;
      const dx = this.pointer.x - this.origin.x, dy = this.pointer.y - this.origin.y, len = Math.hypot(dx, dy);
      if (len > 6) { this.ax = dx / len; this.ay = dy / len; } // right on top of the player there is no direction, keep the last one
      return;
    }
    if (x || y) {
      this.aimT = now;
      if (x && y) this.aimDiagT = now;
      else if (now - this.aimDiagT < 70) return; // same as for walking: hold the diagonal while letting go
      this.ax = x; this.ay = y;
    } else if (now - this.aimT > 200) { this.ax = 0; this.ay = 0; } // keep the aim while changing keys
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

/** Names of the buttons by their number: the standard mapping, and what Linux reports without it */
const PAD_ORDER = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3'];
const PAD_ORDER_RAW = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'Back', 'Start', '', 'L3', 'R3'];
const PLAYSTATION: Record<string, string> = { A: 'PsCross', X: 'PsSquare', B: 'PsCircle', Y: 'PsTriangle', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2' };

export class Pad extends Device {
  readonly id: string;
  readonly kind = 'pad';
  private symbols: Record<string, string> = {};
  /** Buttons pressed now and at the time before, by name */
  private down = new Set<string>();
  private before = new Set<string>();
  get name(): string { return t.devices.padNumber(this.index + 1); }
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
    this.buttons = this.menuBits = (this.down.has('Start') ? START : 0) | (this.down.has(PAGE_KEYS.pad) ? PAGE : 0);
    for (const [a, bit] of BUTTONS) {
      if (this.layouts.pad[a]!.some((k) => this.down.has(k))) this.buttons |= bit;
      if (DEFAULTS.pad[a]!.some((k) => this.down.has(k))) this.menuBits |= bit;
    }
    if (this.layouts.pad.reload!.some((k) => this.down.has(k))) this.buttons |= BTN_RELOAD;
    if (this.down.has('A')) this.menuBits |= SEAT;
  }
  override rumble(strength: number, ms: number): void {
    const p = navigator.getGamepads()[this.index] as (Gamepad & { vibrationActuator?: { playEffect(t: string, o: object): Promise<unknown> } }) | null;
    p?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.7 }).catch(() => {});
  }
}

const binds = (l: Layout, key: string) => Object.values(l).some((keys) => keys.includes(key));

/** Waits for the next key or button to use it for an action. null: cancelled. from: whose presses count */
interface Question { id: LayoutId; from: (d: Device) => boolean; answer: (key: string | null) => void; refuse: (key: string) => void }

export class Inputs {
  /** Together with the mouse. There is only one, so only one person at this screen can play with it. */
  readonly keyboard: Keyboard;
  readonly devices: Device[];
  onKey: (code: string) => void = () => {};
  private keyboardPlays = false;
  private question: Question | null = null;
  /** The press that answered a question does nothing else */
  private answered = false;
  private swallowClick = false;
  private answeredByMouse = -1e9;

  /** layouts is read all the time, so changes in there work right away */
  constructor(private readonly layouts: Layouts) {
    this.keyboard = new Keyboard(layouts);
    this.devices = [this.keyboard];
    const board = (navigator as { keyboard?: { getLayoutMap?(): Promise<Iterable<[string, string]>> } }).keyboard;
    board?.getLayoutMap?.().then((m) => { for (const [code, key] of m) learn(code, key); }).catch(() => {});

    addEventListener('keydown', (e) => {
      if (this.question) {
        e.preventDefault();
        if (e.repeat) return;
        if (!e.shiftKey) learn(e.code, e.key);
        if (!this.question.from(this.keyboard)) return;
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
      this.keyboard.pressed(e.code);
      this.onKey(e.code);
    });
    addEventListener('keyup', (e) => {
      held.delete(e.code);
      if (e.code === 'AltLeft' && this.inUse(e.code)) e.preventDefault(); // or the browser opens its menu
    });
    addEventListener('blur', () => held.clear());
    // Clicks on menus and on the panel of the lab are not shots, and moving there is not aiming
    const track = (e: MouseEvent): boolean => {
      const field = this.keyboardPlays && e.target instanceof Element && !!e.target.closest('#stage');
      this.keyboard.mouse(e, field);
      return field;
    };
    addEventListener('mousemove', track);
    addEventListener('mousedown', (e) => {
      const button = MOUSE_BUTTONS[e.button], target = e.target;
      this.swallowClick = false;
      if (this.question?.id === 'keyboard') {
        e.preventDefault();
        if (!button) return;
        this.swallowClick = e.button === 0;
        this.answeredByMouse = performance.now();
        this.reply(button);
        return;
      }
      if (this.question?.from(this.keyboard)) this.cancel(); // a click somewhere else means something else
      const field = track(e);
      if (!button) return;
      if (button === 'MouseLeft' && target instanceof Element && target.closest('.slot:not(.on)') && !target.closest('button')) tapped.add(SEAT_CLICK);
      if (!field) return;
      if (button === 'MouseMiddle') e.preventDefault(); // no scrolling
      held.add(button);
      tapped.add(button);
    });
    addEventListener('mouseup', (e) => held.delete(MOUSE_BUTTONS[e.button] ?? ''));
    addEventListener('click', (e) => { if (this.swallowClick) { this.swallowClick = false; e.stopImmediatePropagation(); } }, true);
    addEventListener('contextmenu', (e) => {
      const asked = performance.now() - this.answeredByMouse < 1000;
      if ((this.keyboardPlays || asked) && !(e.target instanceof HTMLInputElement)) e.preventDefault();
    });
  }

  /** The browser must not react to these keys, e.g. by scrolling */
  private inUse(code: string): boolean {
    return ['Escape', 'Enter', 'F3', PAGE_KEYS.keyboard, ...Object.values(ARROWS)].includes(code) || [this.layouts, DEFAULTS].some((all) => Object.values(all).some((l) => binds(l, code)));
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
  /** One of these devices does something with the key */
  binds(joined: readonly Device[], key: string): boolean {
    return joined.some((d) => binds(this.layouts[d.kind], key));
  }

  // ── Devices ──────────────────────────────────────────────────────

  /**
   * The device with this id. A browser reports a controller only after a button press, so one that is not there
   * yet gets its place now and works as soon as it shows up. Older versions had several keyboards, now it is the one.
   */
  device(id: string): Device | null {
    if (id.startsWith('kb')) return this.keyboard;
    let found = this.devices.find((d) => d.id === id);
    const pad = /^pad(\d+)$/.exec(id);
    if (!found && pad) this.devices.push((found = new Pad(Number(pad[1]), this.layouts)));
    return found ?? null;
  }

  /** joined: the devices in use */
  poll(joined: readonly Device[]): void {
    this.answered = false;
    this.keyboardPlays = joined.includes(this.keyboard);
    document.body.classList.toggle('mouse', this.keyboardPlays && this.keyboard.mouseAims);
    for (const p of navigator.getGamepads?.() ?? [])
      if (p && !this.devices.some((d) => d instanceof Pad && d.index === p.index)) this.devices.push(new Pad(p.index, this.layouts));
    for (const d of this.devices) d.poll();
    tapped.clear();
    const q = this.question;
    if (!q) return;
    const pressed = this.devices.map((d) => (d instanceof Pad && q.from(d) ? d.fresh : null)).find((k) => k !== null);
    if (pressed === 'Start') this.reply(null);
    else if (pressed && q.id === 'pad') this.reply(pressed);
  }
}
