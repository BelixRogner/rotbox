import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, BTN_SECONDARY, type PlayerInput } from './sim/sim';

/** Beschriftung der vier Aktionstasten: Primärwaffe, Sekundärwaffe, Fähigkeit 1, Fähigkeit 2 */
export type Labels = readonly [string, string, string, string];

export interface MenuInput {
  up: boolean; down: boolean; left: boolean; right: boolean;
  confirm: boolean; alt: boolean; back: boolean; extra: boolean; start: boolean;
}

const START = 16;

export abstract class Device {
  abstract readonly id: string;
  abstract readonly name: string;
  abstract readonly labels: Labels;
  protected mx = 0;
  protected my = 0;
  protected buttons = 0;
  /** Kurze Tipper zwischen zwei Simulationsschritten gehen nicht verloren */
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

  consume(): PlayerInput {
    const b = this.latch;
    this.latch = this.buttons;
    return { mx: this.mx, my: this.my, buttons: b & 15 };
  }

  /** Einmal pro Bild aufrufen: liefert nur neue Tastendrücke, Richtungen mit Wiederholung. */
  menu(now: number): MenuInput {
    const hit = this.buttons & ~this.menuPrev;
    this.menuPrev = this.buttons;
    this.latch = this.buttons;
    this.startPrev = !!(this.buttons & START);
    const dir = Math.hypot(this.mx, this.my) < 0.5 ? '' : Math.abs(this.mx) > Math.abs(this.my) ? (this.mx > 0 ? 'r' : 'l') : this.my > 0 ? 'd' : 'u';
    let fire = '';
    if (dir !== this.dirPrev) { fire = dir; this.dirNext = now + 380; } else if (dir && now >= this.dirNext) { fire = dir; this.dirNext = now + 130; }
    this.dirPrev = dir;
    return {
      up: fire === 'u', down: fire === 'd', left: fire === 'l', right: fire === 'r',
      confirm: !!(hit & BTN_PRIMARY), alt: !!(hit & BTN_SECONDARY), back: !!(hit & BTN_ABILITY1), extra: !!(hit & BTN_ABILITY2), start: !!(hit & START),
    };
  }

  private startPrev = false;
  /** Neuer Druck auf Start/Esc während des Spiels */
  startPressed(): boolean {
    const on = !!(this.buttons & START), hit = on && !this.startPrev;
    this.startPrev = on;
    // Das Pausenmenü soll denselben Druck nicht noch einmal sehen
    if (hit) this.menuPrev = this.buttons;
    return hit;
  }

  rumble(_strength: number, _ms: number): void {}
}

interface KeyMap { up: string; down: string; left: string; right: string; actions: readonly [string, string, string, string]; start: readonly string[] }
const held = new Set<string>();
const tapped = new Set<string>();

class Keyboard extends Device {
  private diagX = 0;
  private diagY = 0;
  private diagT = 0;
  constructor(readonly id: string, readonly name: string, private readonly map: KeyMap, readonly labels: Labels) { super(); }
  protected read(): void {
    const on = (k: string) => held.has(k) || tapped.has(k);
    this.mx = (held.has(this.map.right) ? 1 : 0) - (held.has(this.map.left) ? 1 : 0);
    this.my = (held.has(this.map.down) ? 1 : 0) - (held.has(this.map.up) ? 1 : 0);
    if (this.mx && this.my) { this.diagX = this.mx; this.diagY = this.my; this.diagT = performance.now(); }
    this.buttons = 0;
    [BTN_PRIMARY, BTN_SECONDARY, BTN_ABILITY1, BTN_ABILITY2].forEach((bit, i) => { if (on(this.map.actions[i]!)) this.buttons |= bit; });
    if (this.map.start.some(on)) this.buttons |= START;
  }
  override consume(): PlayerInput {
    const f = super.consume();
    // Beim Loslassen einer Diagonale gehen nie beide Tasten gleichzeitig hoch. Kurz die Schräge halten,
    // sonst springt die Schussrichtung ungewollt zurück auf gerade.
    if (!(f.mx && f.my) && performance.now() - this.diagT < 70) { f.ax = this.diagX; f.ay = this.diagY; }
    return f;
  }
}

class Pad extends Device {
  readonly id: string;
  readonly name: string;
  readonly labels: Labels;
  constructor(readonly index: number, pad: Gamepad) {
    super();
    this.id = `pad${index}`;
    this.name = `Controller ${index + 1}`;
    const sony = /054c|playstation|dualshock|dualsense/i.test(pad.id);
    this.labels = sony ? ['✕', '□', '○', '△'] : ['A', 'X', 'B', 'Y'];
  }
  protected read(): void {
    const p = navigator.getGamepads()[this.index];
    this.connected = !!p?.connected;
    this.buttons = 0; this.mx = 0; this.my = 0;
    if (!p) return;
    const x = p.axes[0] ?? 0, y = p.axes[1] ?? 0, len = Math.hypot(x, y), dead = 0.22;
    if (len > dead) { const s = Math.min(1, (len - dead) / (0.92 - dead)) / len; this.mx = x * s; this.my = y * s; }
    const on = (i: number) => !!p.buttons[i]?.pressed;
    let dx = (on(15) ? 1 : 0) - (on(14) ? 1 : 0), dy = (on(13) ? 1 : 0) - (on(12) ? 1 : 0);
    // Ohne Standard-Belegung meldet z. B. Firefox unter Linux das Steuerkreuz als Achsen
    if (p.mapping !== 'standard' && p.axes.length >= 8) { dx = Math.round(p.axes[6]!); dy = Math.round(p.axes[7]!); }
    if (dx || dy) { const l = Math.hypot(dx, dy); this.mx = dx / l; this.my = dy / l; }
    if (on(0)) this.buttons |= BTN_PRIMARY;
    if (on(2)) this.buttons |= BTN_SECONDARY;
    if (on(1)) this.buttons |= BTN_ABILITY1;
    if (on(3)) this.buttons |= BTN_ABILITY2;
    if (on(p.mapping === 'standard' ? 9 : 7)) this.buttons |= START;
  }
  override rumble(strength: number, ms: number): void {
    const p = navigator.getGamepads()[this.index] as (Gamepad & { vibrationActuator?: { playEffect(t: string, o: object): Promise<unknown> } }) | null;
    p?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.7 }).catch(() => {});
  }
}

const KEYS1: KeyMap = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', actions: ['KeyJ', 'KeyK', 'KeyL', 'KeyI'], start: ['Enter', 'Escape'] };
const KEYS2: KeyMap = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', actions: ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad5'], start: ['NumpadEnter'] };
const USED = new Set([KEYS1, KEYS2].flatMap((m) => [m.up, m.down, m.left, m.right, ...m.actions, ...m.start]));

export class Inputs {
  readonly devices: Device[] = [
    new Keyboard('kb1', 'Tastatur WASD', KEYS1, ['J', 'K', 'L', 'I']),
    new Keyboard('kb2', 'Tastatur Pfeile', KEYS2, ['Num 1', 'Num 2', 'Num 3', 'Num 5']),
  ];
  onKey: (code: string) => void = () => {};

  constructor() {
    addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (USED.has(e.code) || e.code === 'F3') e.preventDefault();
      if (e.repeat) return;
      held.add(e.code);
      tapped.add(e.code);
      this.onKey(e.code);
    });
    addEventListener('keyup', (e) => held.delete(e.code));
    addEventListener('blur', () => held.clear());
  }

  poll(): void {
    for (const p of navigator.getGamepads?.() ?? [])
      if (p && !this.devices.some((d) => d instanceof Pad && d.index === p.index)) this.devices.push(new Pad(p.index, p));
    for (const d of this.devices) d.poll();
    tapped.clear();
  }
}
