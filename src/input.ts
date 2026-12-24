import { t } from './i18n';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_ALL, BTN_PRIMARY, BTN_RELOAD, BTN_SECONDARY, type PlayerInput } from './sim/sim';

/** Labels of the four action buttons: primary weapon, secondary weapon, ability 1, ability 2 */
export type Labels = readonly [string, string, string, string];

export interface MenuInput {
  up: boolean; down: boolean; left: boolean; right: boolean;
  confirm: boolean; alt: boolean; back: boolean; extra: boolean; start: boolean;
  /** Enter on a keyboard. Also counts as start, screens that need it for something else check it first. */
  enter: boolean;
}

/** Only for menus, above the buttons of the simulation */
const START = 32, ENTER = 64;

export abstract class Device {
  abstract readonly id: string;
  abstract get name(): string;
  abstract readonly labels: Labels;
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
  get aiming(): boolean { return this.ax !== 0 || this.ay !== 0; }
  /** Aim for moving through menus */
  protected get menuAim(): readonly [number, number] { return [this.ax, this.ay]; }

  consume(): PlayerInput {
    const b = this.latch;
    this.latch = this.buttons;
    const f: PlayerInput = { mx: this.mx, my: this.my, buttons: b & BTN_ALL };
    if (this.ax || this.ay) { f.ax = this.ax; f.ay = this.ay; }
    return f;
  }

  /** Call once per frame: returns new button presses only, directions repeat when held. */
  menu(now: number): MenuInput {
    const hit = this.buttons & ~this.menuPrev;
    this.menuPrev = this.buttons;
    this.latch = this.buttons;
    this.startPrev = !!(this.buttons & START);
    // Aiming keys and the right stick also move through menus
    const still = Math.hypot(this.mx, this.my) < 0.5, [x, y] = still ? this.menuAim : [this.mx, this.my];
    const dir = Math.hypot(x, y) < 0.5 ? '' : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'r' : 'l') : y > 0 ? 'd' : 'u';
    let fire = '';
    if (dir !== this.dirPrev) { fire = dir; this.dirNext = now + 380; } else if (dir && now >= this.dirNext) { fire = dir; this.dirNext = now + 130; }
    this.dirPrev = dir;
    return {
      up: fire === 'u', down: fire === 'd', left: fire === 'l', right: fire === 'r',
      confirm: !!(hit & BTN_PRIMARY), alt: !!(hit & BTN_SECONDARY), back: !!(hit & BTN_ABILITY1), extra: !!(hit & BTN_ABILITY2), start: !!(hit & START), enter: !!(hit & ENTER),
    };
  }

  private startPrev = false;
  /** New press of Start/Esc during the game */
  startPressed(): boolean {
    const on = !!(this.buttons & START), hit = on && !this.startPrev;
    this.startPrev = on;
    // The menu must not see the same press again
    if (hit) this.menuPrev = this.buttons;
    return hit;
  }

  rumble(_strength: number, _ms: number): void {}
}

type Keys = readonly string[];
interface KeyMap { up: string; down: string; left: string; right: string; actions: readonly [Keys, Keys, Keys, Keys]; reload: Keys; start: Keys; enter: string }
const held = new Set<string>();
const tapped = new Set<string>();

class Keyboard extends Device {
  private diagX = 0;
  private diagY = 0;
  private diagT = 0;
  private aimT = -1e9;
  private aimDiagT = -1e9;
  /** Aiming keys held right now, without the delay that keeps the aim steady. Otherwise menus would miss quick taps. */
  private aimKeys: readonly [number, number] = [0, 0];
  /** Keys for aiming, null = face where you walk */
  aimMap: KeyMap | null = null;
  constructor(readonly id: 'kb1' | 'kb2', private readonly map: KeyMap, private readonly keyNames: () => Labels, override readonly enterLabel: string) { super(); }
  get labels(): Labels { return this.keyNames(); }
  get name(): string { return t.devices[this.id]; }
  protected override get menuAim(): readonly [number, number] { return this.aimKeys; }
  protected read(): void {
    const on = (k: string) => held.has(k) || tapped.has(k);
    this.mx = (held.has(this.map.right) ? 1 : 0) - (held.has(this.map.left) ? 1 : 0);
    this.my = (held.has(this.map.down) ? 1 : 0) - (held.has(this.map.up) ? 1 : 0);
    if (this.mx && this.my) { this.diagX = this.mx; this.diagY = this.my; this.diagT = performance.now(); }
    this.readAim(performance.now());
    this.buttons = 0;
    [BTN_PRIMARY, BTN_SECONDARY, BTN_ABILITY1, BTN_ABILITY2].forEach((bit, i) => { if (this.map.actions[i]!.some(on)) this.buttons |= bit; });
    if (this.map.reload.some(on)) this.buttons |= BTN_RELOAD;
    if (this.map.start.some(on)) this.buttons |= START;
    if (on(this.map.enter)) this.buttons |= START | ENTER;
  }
  private readAim(now: number): void {
    const m = this.aimMap;
    const x = m ? (held.has(m.right) ? 1 : 0) - (held.has(m.left) ? 1 : 0) : 0, y = m ? (held.has(m.down) ? 1 : 0) - (held.has(m.up) ? 1 : 0) : 0;
    this.aimKeys = [x, y];
    if (x || y) {
      this.aimT = now;
      if (x && y) this.aimDiagT = now;
      else if (now - this.aimDiagT < 70) return; // same as for walking: hold the diagonal while letting go
      this.ax = x; this.ay = y;
    } else if (!m || now - this.aimT > 200) { this.ax = 0; this.ay = 0; } // keep the aim while changing keys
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

export class Pad extends Device {
  readonly id: string;
  labels: Labels = ['A', 'X', 'B', 'Y'];
  get name(): string { return t.devices.pad(this.index + 1); }
  constructor(readonly index: number) {
    super();
    this.id = `pad${index}`;
  }
  protected read(): void {
    const p = navigator.getGamepads?.()[this.index];
    this.connected = !!p?.connected;
    this.buttons = 0; this.mx = 0; this.my = 0; this.ax = 0; this.ay = 0;
    if (!p) return;
    if (/054c|playstation|dualshock|dualsense/i.test(p.id)) this.labels = ['✕', '□', '○', '△'];
    const x = p.axes[0] ?? 0, y = p.axes[1] ?? 0, len = Math.hypot(x, y), dead = 0.22;
    if (len > dead) { const s = Math.min(1, (len - dead) / (0.92 - dead)) / len; this.mx = x * s; this.my = y * s; }
    // Without the standard mapping, Linux reports the triggers as axes 2 and 5 and the right stick as 3 and 4
    const std = p.mapping === 'standard', raw = !std && p.axes.length >= 8;
    const rx = p.axes[std ? 2 : 3] ?? 0, ry = p.axes[std ? 3 : 4] ?? 0, rl = Math.hypot(rx, ry);
    if ((std || raw) && rl > 0.35) { this.ax = rx / rl; this.ay = ry / rl; }
    const on = (i: number) => !!p.buttons[i]?.pressed;
    const lt = std ? on(6) : raw && p.axes[2]! > 0.2, rt = std ? on(7) : raw && p.axes[5]! > 0.2;
    let dx = (on(15) ? 1 : 0) - (on(14) ? 1 : 0), dy = (on(13) ? 1 : 0) - (on(12) ? 1 : 0);
    // Without the standard mapping, e.g. Firefox on Linux reports the d-pad as axes
    if (raw) { dx = Math.round(p.axes[6]!); dy = Math.round(p.axes[7]!); }
    if (dx || dy) { const l = Math.hypot(dx, dy); this.mx = dx / l; this.my = dy / l; }
    // Shoulder buttons double A, X, B and Y, because the right thumb is on the stick while aiming
    if (on(0) || rt) this.buttons |= BTN_PRIMARY;
    if (on(2) || lt) this.buttons |= BTN_SECONDARY;
    if (on(1) || on(4)) this.buttons |= BTN_ABILITY1;
    if (on(3) || on(5)) this.buttons |= BTN_ABILITY2;
    if (on(std ? 11 : 10)) this.buttons |= BTN_RELOAD; // press the right stick
    if (on(std ? 9 : 7)) this.buttons |= START;
  }
  override rumble(strength: number, ms: number): void {
    const p = navigator.getGamepads()[this.index] as (Gamepad & { vibrationActuator?: { playEffect(t: string, o: object): Promise<unknown> } }) | null;
    p?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.7 }).catch(() => {});
  }
}

const KEYS1: KeyMap = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', actions: [['Space', 'KeyJ'], ['KeyV', 'KeyK'], ['KeyQ', 'KeyL'], ['KeyE', 'KeyI']], reload: ['KeyR'], start: ['Escape'], enter: 'Enter' };
const KEYS2: KeyMap = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', actions: [['Numpad1'], ['Numpad2'], ['Numpad3'], ['Numpad5']], reload: ['Numpad0'], start: [], enter: 'NumpadEnter' };
const USED = new Set([KEYS1, KEYS2].flatMap((m) => [m.up, m.down, m.left, m.right, ...m.actions.flat(), ...m.reload, ...m.start, m.enter]));

export class Inputs {
  private readonly kb1 = new Keyboard('kb1', KEYS1, () => [t.keys.space, 'V', 'Q', 'E'], 'Enter');
  private readonly kb2 = new Keyboard('kb2', KEYS2, () => ['Num 1', 'Num 2', 'Num 3', 'Num 5'], 'Num Enter');
  readonly devices: Device[] = [this.kb1, this.kb2];
  onKey: (code: string) => void = () => {};

  constructor() {
    addEventListener('keydown', (e) => {
      // Typing a game code must not move anybody
      if (e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement) return;
      if (USED.has(e.code) || e.code === 'F3') e.preventDefault();
      if (e.repeat) return;
      held.add(e.code);
      tapped.add(e.code);
      this.onKey(e.code);
    });
    addEventListener('keyup', (e) => held.delete(e.code));
    addEventListener('blur', () => held.clear());
  }

  /**
   * The device with this id. A browser reports a controller only after a button press, so one that is not there
   * yet gets its place now and works as soon as it shows up.
   */
  device(id: string): Device | null {
    let found = this.devices.find((d) => d.id === id);
    const pad = /^pad(\d+)$/.exec(id);
    if (!found && pad) this.devices.push((found = new Pad(Number(pad[1]))));
    return found ?? null;
  }

  /** joined: the devices in use. The arrow keys aim for keyboard 1 as long as nobody walks with them. */
  poll(joined: readonly Device[]): void {
    this.kb1.aimMap = joined.includes(this.kb2) ? null : KEYS2;
    for (const p of navigator.getGamepads?.() ?? [])
      if (p && !this.devices.some((d) => d instanceof Pad && d.index === p.index)) this.devices.push(new Pad(p.index));
    for (const d of this.devices) d.poll();
    tapped.clear();
  }
}
