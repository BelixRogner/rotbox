/**
 * The info box next to whatever the mouse rests on. Elements only carry data-info, see about() in src/info.ts. The
 * document listens instead of the elements, because menus are rebuilt from strings all the time.
 */

/** How long the mouse has to rest, in milliseconds. During a fight it often crosses the panel at the bottom. */
const PAUSE = 250, FIGHT_PAUSE = 700;
/** A resting hand still trembles by this many pixels */
const TREMBLE = 3;
const GAP = 8, EDGE = 6;

export interface Box { left: number; top: number; right: number; bottom: number }
interface Size { width: number; height: number }

/**
 * Where the box goes: never onto the anchor, always inside the window. panel: the card or column around it, better not
 * to cover that either: next to a tall one, above a wide one. height: only if there is not enough room for all of it.
 */
export function place(anchor: Box, { width, height }: Size, view: Size, panel?: Box): { left: number; top: number; height?: number } {
  const within = (at: number, size: number, all: number) => Math.max(EDGE, Math.min(at, all - EDGE - size));
  const x = within((anchor.left + anchor.right - width) / 2, width, view.width), y = within(anchor.top, height, view.height);
  const over = (b: Box) => ({ left: x, top: b.top - GAP - height }), under = (b: Box) => ({ left: x, top: b.bottom + GAP });
  const beside = (b: Box) => [{ left: b.right + GAP, top: y }, { left: b.left - GAP - width, top: y }];
  const fits = (p: { left: number; top: number }) => p.left >= EDGE && p.top >= EDGE && p.left + width <= view.width - EDGE && p.top + height <= view.height - EDGE;
  const around = panel ? (panel.right - panel.left > panel.bottom - panel.top ? [over(panel), under(panel)] : beside(panel)) : [];
  const found = [...around, over(anchor), under(anchor), ...beside(anchor)].find(fits);
  if (found) return found;
  const above = anchor.top - GAP - EDGE, below = view.height - anchor.bottom - GAP - EDGE;
  return above > below ? { left: x, top: EDGE, height: Math.max(0, above) } : { ...under(anchor), height: Math.max(0, below) };
}

const inside = (b: Box, x: number, y: number) => x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
const screen = () => document.body.dataset.screen;

export class InfoBox {
  private x = -1;
  private y = -1;
  /** Where the mouse came to rest, and when */
  private rest = { x: -1, y: -1, since: 0 };
  private timer = 0;
  /** What the box is about right now, and where that was */
  private shown: { element: HTMLElement; ref: string; screen: string | undefined; at: Box } | null = null;

  private readonly root = document.createElement('div');

  /** describe: turns the value of data-info into HTML */
  constructor(private readonly describe: (ref: string) => string) {
    this.root.id = 'info';
    this.root.role = 'tooltip';
    this.root.hidden = true;
    document.body.append(this.root);
    document.addEventListener('mousemove', (e) => this.move(e), { capture: true, passive: true });
    document.addEventListener('mousedown', () => this.hide(), true);
    document.documentElement.addEventListener('mouseleave', () => this.hide());
    addEventListener('blur', () => this.hide());
  }

  private move(e: MouseEvent): void {
    // Browsers report a mouse that lies still when something below it changes
    if (e.clientX === this.x && e.clientY === this.y) return;
    this.x = e.clientX;
    this.y = e.clientY;
    if (e.buttons) { this.hide(); return; }
    if (this.shown) {
      const over = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-info]') : null;
      if (inside(this.shown.element.getBoundingClientRect(), this.x, this.y) && (!over || over.dataset.info === this.shown.ref)) return;
      this.hide();
    }
    if (this.timer && Math.hypot(this.x - this.rest.x, this.y - this.rest.y) <= TREMBLE) return;
    this.rest = { x: this.x, y: this.y, since: performance.now() };
    this.wait(PAUSE);
  }

  private wait(ms: number): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.look(), ms);
  }

  private look(): void {
    this.timer = 0;
    const element = this.find();
    if (!element) return;
    const left = this.rest.since + FIGHT_PAUSE - performance.now();
    if (screen() === 'game' && element.closest('#players') && left > 0) this.wait(left);
    else this.show(element);
  }

  /** What the mouse points at. The panels of the players let the mouse through to the field, so they are looked up by their place. */
  private find(): HTMLElement | null {
    const top = document.elementFromPoint(this.x, this.y), hit = (e: Element) => inside(e.getBoundingClientRect(), this.x, this.y);
    const direct = top?.closest<HTMLElement>('[data-info]');
    if (direct) return hit(direct) ? direct : null;
    if (!top?.closest('#stage') && !top?.classList.contains('screen')) return null;
    const cell = [...document.querySelectorAll<HTMLElement>('#players [data-info]')].find(hit);
    return cell && getComputedStyle(cell).visibility === 'visible' ? cell : null;
  }

  private show(element: HTMLElement): void {
    const ref = element.dataset.info!, { root } = this, at = element.getBoundingClientRect(), before = this.shown;
    this.shown = { element, ref, screen: screen(), at };
    root.innerHTML = this.describe(ref);
    root.style.maxHeight = '';
    root.style.left = root.style.top = '0';
    root.hidden = false;
    this.put(element, at);
    if (!before) requestAnimationFrame(() => this.watch());
  }

  private put(element: HTMLElement, at: Box): void {
    const { style } = this.root, { left, top, height } = place(at, this.root.getBoundingClientRect(), { width: innerWidth, height: innerHeight }, element.closest('.slot, .pl, .col, #lab, #showcase')?.getBoundingClientRect());
    Object.assign(style, { left: `${left}px`, top: `${top}px`, maxHeight: height === undefined ? '' : `${height}px` });
  }

  /** Runs only while the box is visible: the menu below it may be rebuilt, scrolled or closed without the mouse moving */
  private watch(): void {
    const { shown } = this;
    if (!shown) return;
    if (!shown.element.isConnected || shown.screen !== screen()) {
      const next = this.find();
      if (next?.dataset.info !== shown.ref) { this.gone(); return; }
      this.show(next);
    } else {
      const at = shown.element.getBoundingClientRect();
      if (!inside(at, this.x, this.y)) { this.gone(); return; }
      if (at.left !== shown.at.left || at.top !== shown.at.top) { shown.at = at; this.put(shown.element, at); }
    }
    requestAnimationFrame(() => this.watch());
  }

  /** Something else is below the resting mouse now. Not in a running game: there the mouse has to move first. */
  private gone(): void {
    this.hide();
    if (screen() !== 'game') this.wait(PAUSE);
  }

  private hide(): void {
    clearTimeout(this.timer);
    this.timer = 0;
    if (!this.shown) return;
    this.shown = null;
    this.root.hidden = true;
    this.root.textContent = '';
  }
}
