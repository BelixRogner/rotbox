import { Rng } from './rng';

export const TILE = 50;
export const COLS = 48;
export const ROWS = 32;
export const WORLD_W = COLS * TILE;
export const WORLD_H = ROWS * TILE;

export interface Prop {
  c: number;
  r: number;
  w: number;
  h: number;
  variant: number;
}

/** Arena mit zufälligen Hindernissen, Wegfindung (Flow-Field) und Sichtlinien. */
export class GameMap {
  readonly solid = new Uint8Array(COLS * ROWS);
  readonly props: Prop[] = [];
  readonly lamps: { x: number; y: number }[] = [];
  /** Entfernung jeder Kachel zum nächsten Spieler, -1 = unerreichbar */
  readonly dist = new Int16Array(COLS * ROWS);
  private queue = new Int32Array(COLS * ROWS);
  /** Ergebnis der letzten collide/steer-Aufrufe, vermeidet Objekte pro Zombie */
  ox = 0;
  oy = 0;

  constructor(rng: Rng) {
    const shapes = [[1, 1], [1, 1], [2, 1], [1, 2], [3, 1], [1, 3], [2, 2]] as const;
    for (let tries = 0; tries < 500 && this.props.length < 26; tries++) {
      const [w, h] = rng.pick(shapes);
      const c = rng.int(3, COLS - 3 - w);
      const r = rng.int(3, ROWS - 3 - h);
      // Die Mitte bleibt frei, dort starten die Spieler.
      if (Math.abs(c + w / 2 - COLS / 2) < 5 && Math.abs(r + h / 2 - ROWS / 2) < 4) continue;
      // Immer mindestens eine freie Kachel Abstand, so bleibt jede Stelle erreichbar.
      let free = true;
      for (let y = r - 1; y <= r + h && free; y++)
        for (let x = c - 1; x <= c + w; x++) if (this.solid[y * COLS + x]) { free = false; break; }
      if (!free) continue;
      for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) this.solid[y * COLS + x] = 1;
      this.props.push({ c, r, w, h, variant: rng.int(0, 3) });
    }
    for (const [fx, fy] of [[0.17, 0.2], [0.5, 0.13], [0.83, 0.2], [0.17, 0.8], [0.5, 0.87], [0.83, 0.8]] as const)
      this.lamps.push({ x: fx * WORLD_W + rng.range(-60, 60), y: fy * WORLD_H + rng.range(-40, 40) });
  }

  isSolid(x: number, y: number): boolean {
    const c = Math.floor(x / TILE), r = Math.floor(y / TILE);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return true;
    return this.solid[r * COLS + c] === 1;
  }

  /** Schiebt einen Kreis aus Wänden und Hindernissen, Ergebnis in ox/oy. */
  collide(x: number, y: number, rad: number): void {
    x = Math.min(WORLD_W - rad, Math.max(rad, x));
    y = Math.min(WORLD_H - rad, Math.max(rad, y));
    const c0 = Math.max(0, Math.floor((x - rad) / TILE)), c1 = Math.min(COLS - 1, Math.floor((x + rad) / TILE));
    const r0 = Math.max(0, Math.floor((y - rad) / TILE)), r1 = Math.min(ROWS - 1, Math.floor((y + rad) / TILE));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++) {
        if (!this.solid[r * COLS + c]) continue;
        const left = c * TILE, top = r * TILE;
        const nx = Math.min(left + TILE, Math.max(left, x)), ny = Math.min(top + TILE, Math.max(top, y));
        const dx = x - nx, dy = y - ny, d2 = dx * dx + dy * dy;
        if (d2 >= rad * rad) continue;
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          x = nx + (dx / d) * rad;
          y = ny + (dy / d) * rad;
        } else {
          // Mittelpunkt steckt im Hindernis: kürzester Weg hinaus
          const l = x - left, ri = left + TILE - x, t = y - top, b = top + TILE - y, m = Math.min(l, ri, t, b);
          if (m === l) x = left - rad;
          else if (m === ri) x = left + TILE + rad;
          else if (m === t) y = top - rad;
          else y = top + TILE + rad;
        }
      }
    this.ox = x;
    this.oy = y;
  }

  lineOfSight(x0: number, y0: number, x1: number, y1: number): boolean {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 18);
    for (let i = 1; i < n; i++) if (this.isSolid(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return false;
    return true;
  }

  updateFlow(targets: readonly { x: number; y: number }[]): void {
    const { dist, queue, solid } = this;
    dist.fill(-1);
    let head = 0, tail = 0;
    for (const t of targets) {
      const i = Math.floor(t.y / TILE) * COLS + Math.floor(t.x / TILE);
      if (dist[i] === -1) { dist[i] = 0; queue[tail++] = i; }
    }
    while (head < tail) {
      const i = queue[head++]!, c = i % COLS, d = dist[i]! + 1;
      if (c > 0 && dist[i - 1] === -1 && !solid[i - 1]) { dist[i - 1] = d; queue[tail++] = i - 1; }
      if (c < COLS - 1 && dist[i + 1] === -1 && !solid[i + 1]) { dist[i + 1] = d; queue[tail++] = i + 1; }
      if (i >= COLS && dist[i - COLS] === -1 && !solid[i - COLS]) { dist[i - COLS] = d; queue[tail++] = i - COLS; }
      if (i < COLS * (ROWS - 1) && dist[i + COLS] === -1 && !solid[i + COLS]) { dist[i + COLS] = d; queue[tail++] = i + COLS; }
    }
  }

  /** Nächster Wegpunkt Richtung Spieler, Ergebnis in ox/oy. */
  steer(x: number, y: number): void {
    const c = Math.min(COLS - 1, Math.max(0, Math.floor(x / TILE))), r = Math.min(ROWS - 1, Math.max(0, Math.floor(y / TILE)));
    let best = this.dist[r * COLS + c]!, bc = c, br = r;
    if (best < 0) best = 32767;
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const nc = c + dc, nr = r + dr;
        if ((!dc && !dr) || nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        const d = this.dist[nr * COLS + nc]!;
        if (d < 0 || d >= best) continue;
        if (dc && dr && (this.solid[r * COLS + nc] || this.solid[nr * COLS + c])) continue;
        best = d; bc = nc; br = nr;
      }
    this.ox = (bc + 0.5) * TILE;
    this.oy = (br + 0.5) * TILE;
  }
}
