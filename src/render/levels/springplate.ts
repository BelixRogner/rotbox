/** Spring Plate: Domino Plate, Quake Plate, Clay Pigeons, Launch Pad. The rules are in src/sim/levels/springplate.ts. */
import { PLATE, SPRUNG, burstRadius } from '../../sim/levels/springplate';
import type { Unit } from '../../sim/units';
import { PLATE as SHEET } from '../../synth';
import { effect } from '../../voices';
import { circle, rr, type Ctx } from '../draw';
import type { Renderer } from '../renderer';
import type { LevelLook, LevelLooks } from './types';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const LINE = 'rgba(8,8,12,.85)', BRASS = 0xffc23a, SLATE = 0xb0c4ff, ROCKET = 0xff4fa0;
const FIREWORKS = [0xff4fa0, 0xffd24a, 0x6af0ff] as const;

/** The way everybody goes: one wide angle after the other */
function arrows(g: Ctx, n: number, fill: string, from = -7): void {
  for (let i = 0; i < n; i++) {
    const x = from + i * 8;
    g.beginPath(); g.moveTo(x - 4, -8); g.lineTo(x + 1, -8); g.lineTo(x + 7, 0); g.lineTo(x + 1, 8); g.lineTo(x - 4, 8); g.lineTo(x + 2, 0); g.closePath();
    g.fillStyle = fill; g.fill(); g.lineWidth = 1; g.strokeStyle = LINE; g.stroke();
  }
}
/** Lamps around the edge: how much is left. Whoever cannot tell the colours sees how many are out. */
const LAMPS = 6;
function lamps(r: Renderer, u: Unit, x: number, y: number, far: number, tint: number): void {
  const left = Math.ceil((u.hp / u.max) * LAMPS - 0.01), last = left <= 1;
  for (let i = 0; i < LAMPS; i++) {
    const a = u.face + Math.PI + (i - (LAMPS - 1) / 2) * 0.5, lx = x + Math.cos(a) * far, ly = y + Math.sin(a) * far, on = i < left && !(last && r.time % 0.4 < 0.2);
    r.things.put(r.atlas.dot, lx, ly, 0, on ? 0.75 : 0.5, on ? 0.75 : 0.5, on ? (last ? 0xff4030 : tint) : 0x1a1c22);
    if (on) r.glow.put(r.atlas.glow, lx, ly, 0, 0.09, 0.09, last ? 0xff4030 : tint, 0.8);
  }
}
/** The plate of a level: its spring is out for a moment after every throw */
const plate = (top: string, tint: number, far = 21, more?: (r: Renderer, u: Unit, x: number, y: number) => void) => (r: Renderer, u: Unit, x: number, y: number): void => {
  const A = r.atlas, out = !!((u.state ?? 0) & SPRUNG), cx = Math.cos(u.face), cy = Math.sin(u.face);
  r.things.put(A.extra.plateBase!, x, y, u.face, far / 21, far / 21);
  lamps(r, u, x, y, far, tint);
  if (out) r.things.put(A.extra.plateSpring!, x + cx * 3, y + cy * 3 - 5, u.face, 1.15);
  r.things.put(A.extra[top]!, x + (out ? cx * 7 : 0), y + (out ? cy * 7 - 10 : 0), u.face, out ? 1.12 : 1);
  r.lights.put(A.glow, x, y, 0, 2, 2, tint, 0.35);
  more?.(r, u, x, y);
};
/** Dust all around, thrown out along the ground */
function gust(r: Renderer, x: number, y: number, n: number, v: number): void {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(-0.2, 0.2);
    r.emit({ tex: r.atlas.smoke, x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.3, 0.5), size: 0.35, grow: 1, alpha: 0.45, tint: 0xa8a090 });
  }
}
/** Streaks in the direction of a throw */
function streaks(r: Renderer, x: number, y: number, a: number, n: number, tint: number, v = 420): void {
  for (let i = 0; i < n; i++) {
    const to = a + rnd(-0.3, 0.3);
    r.emit({ tex: r.atlas.bullet, x, y, vx: Math.cos(to) * v * rnd(0.5, 1), vy: Math.sin(to) * v * rnd(0.5, 1), rot: to, life: rnd(0.14, 0.28), size: rnd(0.7, 1.2), tint, glow: true });
  }
}
/** Put down: a wave as wide as it reaches */
const slam = (tint: number): NonNullable<LevelLook['forms']>[number] => (r, e) => {
  r.shake = Math.min(12, r.shake + 4);
  r.light(e.x, e.y, 320, tint, 0.22);
  r.emit({ tex: r.atlas.ring, x: e.x, y: e.y, life: 0.26, size: 0.3, grow: burstRadius / 9, drag: 0, tint, glow: true });
  gust(r, e.x, e.y, 14, 300);
};
const fling = (tint: number): NonNullable<LevelLook['forms']>[number] => (r, e) => {
  r.emit({ tex: r.atlas.ring, x: e.x, y: e.y, life: 0.2, size: 0.25, grow: 4, tint, glow: true });
  streaks(r, e.x, e.y, e.a, 4 + e.n * 2, tint);
  gust(r, e.x, e.y, 5, 90);
};
const forms = (tint: number): NonNullable<LevelLook['forms']> => ({ [PLATE.burst]: slam(tint), [PLATE.throw]: fling(tint), [PLATE.jump]: fling(tint) });

/** A plate with cut corners, seen from above */
function sheet(g: Ctx, half: number, cut: number, fill: string, lw = 1.8): void {
  g.beginPath();
  for (const [x, y] of [[half - cut, -half], [half, cut - half], [half, half - cut], [half - cut, half], [cut - half, half], [-half, half - cut], [-half, cut - half], [cut - half, -half]] as const) g.lineTo(x, y);
  g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = LINE; g.stroke();
}

export const springplate: LevelLooks = {
  textures: {
    plateBase: [50, 50, (g) => { sheet(g, 17, 6, '#2c323c'); circle(g, 0, 0, 11, '#171b22', 1.2); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; circle(g, Math.cos(a) * 18, Math.sin(a) * 18, 2.6, '#6b7583', 1); } }],
    plateSpring: [30, 30, (g) => { g.lineCap = 'round'; for (const [w, c] of [[5, '#14161b'], [2.6, '#c3ccd8']] as const) { g.lineWidth = w; g.strokeStyle = c; for (const r of [5, 9.5]) { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); } } }],
    // Sheet metal with yellow angles
    plateTop1: [36, 36, (g) => { sheet(g, 14.5, 5, '#8792a1'); rr(g, -12, -11.5, 24, 3, 1, '#aab4c1', '', 0); arrows(g, 2, '#ffc23a'); }],
    // A bumper at the front that knocks the next ones over
    plateTop2: [44, 38, (g) => { sheet(g, 14.5, 5, '#a55a38'); rr(g, 11, -15, 7, 30, 3, '#ff9a3c'); rr(g, 13, -12, 2, 24, 1, '#ffd09a', '', 0); arrows(g, 2, '#ffe1a0', -9); }],
    // Rubber and cracks around a heavy middle
    plateTop3: [44, 44, (g) => {
      sheet(g, 16, 6, '#3f5488'); circle(g, 0, 0, 12, '#6f8ad0', 1.4);
      g.strokeStyle = '#dbe6ff'; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; g.beginPath(); g.moveTo(Math.cos(a) * 12.5, Math.sin(a) * 12.5); g.lineTo(Math.cos(a + 0.12) * 15, Math.sin(a + 0.12) * 15); g.lineTo(Math.cos(a - 0.05) * 18.5, Math.sin(a - 0.05) * 18.5); g.stroke(); }
      arrows(g, 2, '#ffffff', -6);
    }],
    // A target
    plateTop4: [44, 44, (g) => { circle(g, 0, 0, 17, '#f0ece2', 1.8); circle(g, 0, 0, 13, '#e0503a', 0.8); circle(g, 0, 0, 8.5, '#f0ece2', 0.8); arrows(g, 1, '#e0503a', -1); for (const s of [-1, 1]) rr(g, -4, s * 16 - 2, 8, 4, 1, '#3a4150'); }],
    // A launch pad with a flame pit and clamps
    plateTop5: [60, 60, (g) => {
      sheet(g, 21, 8, '#dfe3ec', 2); sheet(g, 16.5, 6, '#596277', 1.2);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); rr(g, 14, -3.5, 10, 7, 1.5, '#ff4fa0'); g.restore(); }
      circle(g, 0, 0, 10.5, '#1d2028', 1.4); arrows(g, 1, '#ffd24a', -1);
    }],
  },
  abilities: {
    springplate: [
      {
        units: { springplate: plate('plateTop1', BRASS) },
        forms: { ...forms(BRASS), [PLATE.land](r, e) { gust(r, e.x, e.y, 4, 70); } },
        formSounds: {
          // The spring lets go: up for people, down for the weight of zombies
          [PLATE.jump]: effect('skill', 0.45, (s) => { s.thump(190, 90, 0.1, 0.6); s.tone('triangle', 190, 620, 0.32, 0.34, 0.01, { attack: 0.005, fm: [0.5, 1.6] }); s.ring(860, 0.2, 0.08, 0, SHEET); s.burst(0.25, 0.2, 'bandpass', 700, 2400, 0.8, 0.05, 0.08); }, { trim: -2 }),
          [PLATE.throw]: effect('strike', 0.5, (s) => { s.driven(2, 0.7, (d) => d.thump(150, 62, 0.14, 1)); s.tone('triangle', 330, 118, 0.34, 0.4, 0.01, { fm: [0.5, 2.2] }); s.ring(520, 0.25, 0.1, 0, SHEET); }, { gate: 90 }),
          [PLATE.land]: effect('strike', 0.22, (s) => { s.thump(125, 55, 0.13, 0.8); s.burst(0.12, 0.45, 'lowpass', 900, 160, 0.8); }, { gate: 70, trim: -5 }),
        },
      },
      {
        units: { springplate: plate('plateTop2', 0xff9a3c) },
        forms: {
          ...forms(0xff9a3c),
          [PLATE.land](r, e) {
            gust(r, e.x, e.y, 8, 130);
            r.emit({ tex: r.atlas.ring, x: e.x, y: e.y, life: 0.2, size: 0.25, grow: 3.6, tint: 0xff9a3c, glow: true });
          },
        },
        formSounds: {
          [PLATE.land]: effect('strike', 0.36, (s) => { s.thump(140, 50, 0.16, 0.9); s.knock([240, 560], 0.08, 0.5, 0.01); s.knock([300, 690], 0.07, 0.4, 0.09); s.knock([360, 820], 0.06, 0.3, 0.16); s.burst(0.14, 0.4, 'lowpass', 1100, 170, 0.8); }, { gate: 80, trim: -3 }),
        },
      },
      {
        units: { springplate: plate('plateTop3', SLATE, 22) },
        forms: {
          ...forms(SLATE),
          [PLATE.quake](r, e) {
            r.shake = Math.min(14, r.shake + 6);
            r.stamp(r.atlas.crater, e.x, e.y, rnd(0, 6.28), 0.9, 0x14161c, 0.6);
            r.light(e.x, e.y, 300, SLATE, 0.2);
            r.emit({ tex: r.atlas.ring, x: e.x, y: e.y, life: 0.3, size: 0.3, grow: 10, drag: 0, tint: SLATE, glow: true });
            gust(r, e.x, e.y, 16, 260);
          },
        },
        formSounds: {
          [PLATE.quake]: effect('heavy', 0.8, (s) => { s.driven(3, 0.9, (d) => { d.thump(150, 38, 0.5, 1, 0, 0.12); d.burst(0.25, 0.9, 'lowpass', 1500, 120, 0.8); }); s.grains(12, 0.5, 0.2, 350, 1500, 0.06); }, { room: 'near', deep: true }),
        },
      },
      {
        units: { springplate: plate('plateTop4', 0xff6a50, 23) },
        forms: forms(0xff6a50),
        formSounds: {
          // As at the shooting range: the arm of the machine, and the disc whirrs away
          [PLATE.throw]: effect('strike', 0.8, (s) => { s.knock([210, 470, 1100], 0.08, 0.7); s.thump(160, 70, 0.12, 0.7); s.tone('triangle', 260, 760, 0.6, 0.24, 0.03, { attack: 0.02, fm: [0.12, 1.2] }); s.burst(0.55, 0.25, 'bandpass', 900, 2600, 1.4, 0.04, 0.1); }, { gate: 90 }),
        },
      },
      {
        units: {
          springplate: plate('plateTop5', ROCKET, 28, (r, u, x, y) => {
            // Light runs around the pad
            const a = r.time * 3 + u.id;
            for (const s of [0, Math.PI]) r.glow.put(r.atlas.glow, x + Math.cos(a + s) * 19, y + Math.sin(a + s) * 19, 0, 0.14, 0.14, ROCKET, 0.8);
          }),
        },
        forms: {
          ...forms(ROCKET),
          [PLATE.throw](r, e, sim) {
            fling(ROCKET)(r, { ...e, a: -Math.PI / 2 }, sim);
            r.light(e.x, e.y, 360, 0xffb060, 0.25);
            for (let i = 0; i < 10; i++) { const a = rnd(0, 6.28), v = rnd(60, 200); r.emit({ tex: r.atlas.smoke, x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.4, 0.8), size: 0.4, grow: 1.3, alpha: 0.5, tint: 0xd8d0c8 }); }
          },
          [PLATE.boom](r, e) {
            const tint = FIREWORKS[e.n % FIREWORKS.length]!, n = r.lowEffects ? 12 : 26;
            r.shake = Math.min(12, r.shake + 3);
            r.light(e.x, e.y, 420, tint, 0.3);
            r.emit({ tex: r.atlas.glow, x: e.x, y: e.y, life: 0.14, size: 1.1, tint: 0xffffff, glow: true });
            // Two rings of stars, the outer one in the colour, and embers that sink
            for (let i = 0; i < n; i++) {
              const a = (i / n) * Math.PI * 2, v = i % 2 ? 330 : 190;
              r.emit({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.35, 0.6), size: i % 2 ? 0.55 : 0.4, tint: i % 2 ? tint : 0xfff2c0, glow: true, drag: 3.4 });
            }
          },
        },
        formSounds: {
          [PLATE.throw]: effect('heavy', 1.1, (s) => { s.driven(2.5, 0.7, (d) => d.thump(170, 52, 0.25, 1)); s.burst(0.95, 0.6, 'bandpass', 500, 3400, 0.9, 0.02, 0.08); s.tone('sine', 620, 2300, 0.9, 0.16, 0.05, { attack: 0.08 }); }, { room: 'near', gate: 120, trim: -2 }),
          [PLATE.boom]: effect('heavy', 1.2, (s) => { s.crack(0.6, 2600); s.driven(3, 0.8, (d) => { d.thump(190, 48, 0.35, 1); d.burst(0.2, 0.9, 'lowpass', 2600, 200, 0.8); }); s.grains(26, 0.8, 0.26, 2600, 8000, 0.16, 5); }, { room: 'far', gate: 90, trim: -3 }),
        },
      },
    ],
  },
};
