/** Playing with the fingers: the device, and whether somebody touches the screen instead of using a mouse, keys or a controller. */
import { t } from './i18n';
import { Device, SEAT, type Labels } from './input';

/** Nothing is printed on glass: hints that need a key are left out for this device */
const NONE: Labels = ['', '', '', ''];

export class Touch extends Device {
  readonly id = 'touch';
  readonly kind = 'touch';
  readonly labels = NONE;
  readonly pageLabel = '';
  /**
   * A finger was used last. Taps count as clicks in menus, but they are no mouse: nothing rests on a thing, and the
   * clicks belong to this device. The body carries it as the class "touch", for larger buttons and other hints.
   */
  active = false;
  private seat = false;
  private menuBits = 0;

  constructor() {
    super();
    this.connected = navigator.maxTouchPoints > 0;
    this.use(matchMedia('(hover: none) and (pointer: coarse)').matches);
    const pointer = (e: PointerEvent) => this.use(e.pointerType === 'touch');
    for (const type of ['pointerdown', 'pointermove'] as const) addEventListener(type, pointer, { capture: true, passive: true });
  }
  get name(): string { return t.devices.touch; }
  sign(): string { return ''; }
  protected override get menuButtons(): number { return this.menuBits; }

  private use(on: boolean): void {
    if (on) this.connected = true;
    if (on === this.active) return;
    this.active = on;
    document.body.classList.toggle('touch', on);
  }
  /** A tap on a free seat */
  sit(): void { this.seat = true; }

  protected read(): void {
    this.menuBits = this.seat ? SEAT : 0;
    this.seat = false;
  }
}
