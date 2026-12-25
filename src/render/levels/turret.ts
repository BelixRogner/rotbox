/** Turret: Flame Tower, Rocket Tower, Storm Tower, Bastion. The rules are in src/sim/levels/turret.ts. */
import { BLAZING, FLAMES, GUN, TURRET, towerFlames } from '../../sim/levels/turret';
import type { Unit } from '../../sim/units';
import { PLATE } from '../../synth';
import { effect } from '../../voices';
import { circle, rr, type Ctx } from '../draw';
import type { Renderer } from '../renderer';
import type { LevelLook, LevelLooks } from './types';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const LINE = 'rgba(8,8,12,.85)', FIRE = 0xff8a2a, BOLT = 0x7fd8ff, TEAL = 0x7dffe0;

/** Legs all around and a plate on top of them */
function stand(g: Ctx, legs: number, far: number, wide: number, leg: string, plate: string, r: number): void {
  for (let i = 0; i < legs; i++) { g.save(); g.rotate((i / legs) * Math.PI * 2 + 0.5); rr(g, 4, -wide / 2, far - 4, wide, 2, leg); rr(g, far - 5, -wide / 2 - 1, 5, wide + 2, 1.5, leg); g.restore(); }
  circle(g, 0, 0, r, plate, 1.8);
}
function corners(g: Ctx, n: number, r: number, fill: string, lw = 2): void {
  g.beginPath();
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = LINE; g.stroke();
}

/** How badly it is hurt: tints, dents, smoke and sparks, the same for all towers */
function wear(r: Renderer, u: Unit, x: number, y: number): { shiver: number; tint: number } {
  const A = r.atlas, left = u.hp / u.max, hurt = left < 0.66, dying = left < 0.33;
  if (dying && Math.random() < 0.25) r.emit({ tex: A.smoke, x: x + rnd(-5, 5), y: y + rnd(-5, 5), vx: rnd(-8, 16), vy: rnd(-48, -24), life: rnd(0.7, 1.3), size: rnd(0.35, 0.55), grow: 1.1, tint: 0x4a4a50, alpha: 0.75, drag: 0.6 });
  if (hurt && Math.random() < (dying ? 0.09 : 0.025)) for (let i = 0; i < 4; i++) r.emit({ x, y, vx: rnd(-160, 160), vy: rnd(-160, 160), life: rnd(0.1, 0.22), size: 0.3, tint: 0xffd060, glow: true });
  if (dying && r.time % 0.5 < 0.25) r.glow.put(A.glow, x, y, 0, 0.3, 0.3, 0xff2010, 0.9);
  return { shiver: dying ? Math.sin(r.time * 43 + u.id) * 0.09 : 0, tint: dying ? 0xb08878 : hurt ? 0xd8c0a8 : 0xffffff };
}
const dents = (r: Renderer, u: Unit, x: number, y: number, a: number) => { if (u.hp / u.max < 0.66) r.things.put(r.atlas.extra.turretDents!, x, y, a); };

/** A tongue of fire over the whole reach. Only sprites that are placed anew every frame, nothing that piles up. */
function flames(r: Renderer, u: Unit, x: number, y: number, range: number, from: number): void {
  const A = r.atlas, n = r.lowEffects ? 9 : 16;
  for (let i = 0; i < n; i++) {
    const k = (r.time * 2.6 + i / n + u.id * 0.37) % 1, d = from + (range - from) * k, turn = u.face + Math.sin(i * 12.9 + Math.floor(r.time * 2.6 + i / n) * 4.1) * FLAMES.angle * 0.72;
    const size = 0.2 + 0.72 * k, tint = k < 0.25 ? 0xffe9a0 : k < 0.6 ? 0xff9a30 : 0xd8401a;
    r.glow.put(A.glow, x + Math.cos(turn) * d, y + Math.sin(turn) * d, 0, size, size, tint, 0.62 * (1 - k * 0.75));
  }
  r.lights.put(A.glow, x + Math.cos(u.face) * range * 0.5, y + Math.sin(u.face) * range * 0.5, 0, range / 38, range / 38, FIRE, 0.55);
  if (Math.random() < 0.25) r.emit({ tex: A.smoke, x: x + Math.cos(u.face) * range * 0.85, y: y + Math.sin(u.face) * range * 0.85, vy: -30, life: 0.6, size: 0.4, grow: 0.8, tint: 0x3a3632, alpha: 0.4 });
}
/** It unfolds: light, dust and sparks in the colour of the level */
const built = (tint: number, size: number): NonNullable<LevelLook['forms']>[number] => (r, e) => {
  r.light(e.x, e.y, 300 * size, tint, 0.3);
  r.emit({ tex: r.atlas.ring, x: e.x, y: e.y, life: 0.35, size: 0.2, grow: 3.2 * size, tint, glow: true });
  for (let i = 0; i < 8 * size; i++) { const a = rnd(0, 6.28), v = rnd(60, 220); r.emit({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.2, 0.45), size: rnd(0.2, 0.4), tint, glow: true, drag: 4 }); }
  for (let i = 0; i < 6; i++) { const a = rnd(0, 6.28); r.emit({ tex: r.atlas.smoke, x: e.x + Math.cos(a) * 14, y: e.y + Math.sin(a) * 14, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50, life: 0.5, size: 0.35, grow: 0.8, alpha: 0.4, tint: 0xa8a090 }); }
};
/** Light that jumps between the coil and its ring, k: how fully it is charged */
function crackle(r: Renderer, x: number, y: number, far: number): void {
  const a = rnd(0, 6.28), d = rnd(far * 0.4, far);
  r.glow.put(r.atlas.cut, x + Math.cos(a) * d * 0.5, y + Math.sin(a) * d * 0.5, a + rnd(-0.4, 0.4), d / 90, 0.8, BOLT, 0.9);
}

export const turret: LevelLooks = {
  textures: {
    flameBase: [52, 52, (g) => { stand(g, 4, 22, 7, '#5a3a30', '#8d4a34', 12.5); circle(g, 0, 0, 8.5, '#5f2c20', 1.2); }],
    // A tank on the back, a wide nozzle with a pilot light in front
    flameGun: [68, 34, (g) => { circle(g, -9, -6, 6, '#e2513c', 1.6); circle(g, -9, 6, 6, '#e2513c', 1.6); rr(g, -8, -5, 20, 10, 4, '#b9793a'); rr(g, 10, -3.2, 13, 6.4, 1.4, '#4a4039'); g.beginPath(); g.moveTo(22, -3.6); g.lineTo(30, -7); g.lineTo(30, 7); g.lineTo(22, 3.6); g.closePath(); g.fillStyle = '#2e2723'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = LINE; g.stroke(); circle(g, 1, 0, 2.6, '#ffd060', 1); }],
    rocketBase: [56, 56, (g) => { stand(g, 4, 25, 9, '#4c5636', '#6f7d49', 13); corners(g, 8, 10, '#59663a', 1.2); }],
    // Two boxes with a tube each and a sight in the middle
    rocketGun: [62, 48, (g) => {
      rr(g, -7, -5, 16, 10, 3, '#3d4630');
      for (const s of [-1, 1]) { rr(g, -14, s * 12 - 7, 34, 14, 2.5, '#8a9a58'); rr(g, -10, s * 12 - 4.5, 22, 2.6, 1, '#b4c47e', '', 0); circle(g, 19, s * 12, 5, '#20241a', 1.4); circle(g, 19.5, s * 12, 3, '#ff6a3a', 0); }
      circle(g, 3, 0, 3, '#ff4a30', 1.1);
    }],
    towerRocket: [34, 16, (g) => { rr(g, -9, -2.8, 18, 5.6, 1.6, '#dfe5d2'); g.beginPath(); g.moveTo(8, -3.2); g.lineTo(15, 0); g.lineTo(8, 3.2); g.closePath(); g.fillStyle = '#e8482e'; g.fill(); g.lineWidth = 1.2; g.strokeStyle = LINE; g.stroke(); for (const s of [-1, 1]) rr(g, -12, s * 4 - 1.6, 7, 3.2, 1, '#e8482e'); }],
    stormBase: [58, 58, (g) => { stand(g, 6, 26, 6, '#35506b', '#4a6d90', 14); circle(g, 0, 0, 9.5, '#25384c', 1.4); }],
    // Copper wound around a coil, turns while it charges
    stormCoil: [48, 48, (g) => { for (let i = 0; i < 6; i++) { g.save(); g.rotate((i / 6) * Math.PI * 2); rr(g, 8, -2.6, 11, 5.2, 2, '#d08a4a'); circle(g, 19, 0, 3, '#e8f8ff', 1.2); g.restore(); } circle(g, 0, 0, 8.5, '#d08a4a', 1.6); circle(g, 0, 0, 5, '#bdf0ff', 1); }],
    bastionBase: [76, 76, (g) => {
      for (let i = 0; i < 8; i++) { g.save(); g.rotate((i / 8) * Math.PI * 2); rr(g, 18, -6, 15, 12, 2.5, i % 2 ? '#4b5566' : '#39424f'); g.restore(); }
      corners(g, 8, 25, '#6b7789', 2.2); corners(g, 8, 18, '#454f5e', 1.4);
      for (let i = 0; i < 4; i++) { g.save(); g.rotate((i / 4) * Math.PI * 2 + 0.785); rr(g, 19, -2, 5, 4, 1, '#7dffe0', '', 0); g.restore(); }
    }],
    bastionGun: [84, 56, (g) => {
      for (const s of [-1, 1]) { rr(g, -16, s * 17 - 6, 24, 12, 2.5, '#5c6a3e'); circle(g, 8, s * 17 - 2.6, 2.4, '#ff6a3a', 1); circle(g, 8, s * 17 + 2.6, 2.4, '#ff6a3a', 1); rr(g, 6, s * 6 - 2.6, 29, 5.2, 1.2, '#2c333d'); rr(g, 31, s * 6 - 3.4, 6, 6.8, 1.2, '#7dffe0'); }
      rr(g, -15, -11, 27, 22, 6, '#d6dde8'); rr(g, -11, -7.5, 14, 15, 3.5, '#8c98a9', '', 0); rr(g, 9, -2.2, 20, 4.4, 1.2, '#b9793a'); circle(g, -4, 0, 5, '#7dffe0', 1.4);
    }],
  },
  abilities: {
    turret: [
      { forms: { [TURRET.build]: built(0xffd060, 0.8) } },
      {
        units: {
          turret(r, u, x, y) {
            const A = r.atlas, { shiver, tint } = wear(r, u, x, y), a = u.face + shiver, on = !!((u.state ?? 0) & BLAZING);
            r.things.put(A.extra.flameBase!, x, y, 0, 1, 1, tint);
            r.things.put(A.extra.flameGun!, x, y, a, 1, 1, tint);
            dents(r, u, x, y, a);
            // The pilot light is always on
            r.glow.put(A.glow, x + Math.cos(a) * 31, y + Math.sin(a) * 31, 0, 0.2, 0.2, on ? 0xffe9a0 : 0x59a8ff, 0.8 + 0.2 * Math.sin(r.time * 31));
            r.lights.put(A.glow, x, y, 0, 3.6, 3.6, 0xffb070, 0.5);
            if (on) flames(r, u, x, y, towerFlames(2), 30);
          },
        },
        forms: { [TURRET.build]: built(FIRE, 1) },
        sounds: {
          used: effect('special', 0.9, (s) => { s.knock([180, 420, 890], 0.12, 0.7); s.knock([240, 560], 0.1, 0.5, 0.12); s.burst(0.5, 0.35, 'bandpass', 500, 1700, 0.9, 0.24, 0.05); s.thump(120, 55, 0.25, 0.6, 0.24); }, { room: 'near' }),
        },
        formSounds: {
          [TURRET.blaze]: effect('rapid', 0.75, (s) => { s.burst(0.7, 0.8, 'lowpass', 900, 520, 0.8, 0, 0.12); s.burst(0.6, 0.25, 'bandpass', 1900, 1200, 0.7, 0.02, 0.15); s.grains(9, 0.55, 0.18, 900, 2600); }, { trim: -1, gate: 200 }),
        },
      },
      {
        units: {
          turret(r, u, x, y) {
            const A = r.atlas, { shiver, tint } = wear(r, u, x, y), a = u.face + shiver, ready = u.cd <= 0.3;
            r.things.put(A.extra.rocketBase!, x, y, 0, 1, 1, tint);
            r.things.put(A.extra.rocketGun!, x, y, a, 1, 1, tint);
            dents(r, u, x, y, a);
            r.glow.put(A.glow, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 0, 0.16, 0.16, 0xff3020, ready || r.time % 0.6 < 0.3 ? 0.9 : 0.25);
            r.lights.put(A.glow, x, y, 0, 3.4, 3.4, 0xffe2a8, 0.5);
          },
        },
        bullet(r, b) {
          if (b.mode === GUN) { r.glow.put(r.atlas.bullet, b.x, b.y, b.a, 0.95, 1.2, TEAL, Math.min(1, (1 - b.k) * 5), 0.8); return; }
          const A = r.atlas, bx = b.x - Math.cos(b.a) * 14, by = b.y - Math.sin(b.a) * 14;
          r.fxBatch.put(A.extra.towerRocket!, b.x, b.y, b.a);
          r.glow.put(A.glow, bx, by, 0, 0.42, 0.42, 0xffa040, 0.9);
          r.glow.put(A.bullet, bx, by, b.a, 0.7, 1.7, 0xffd890, 0.9, 1);
          r.lights.put(A.glow, b.x, b.y, 0, 2, 2, FIRE, 0.5);
          if (Math.random() < 0.6) r.emit({ tex: A.smoke, x: bx, y: by, vx: rnd(-14, 14), vy: rnd(-14, 14), life: rnd(0.35, 0.6), size: 0.2, grow: 0.7, alpha: 0.5, tint: 0xc8c4bc });
        },
        forms: {
          [TURRET.build]: built(0xb6e070, 1.1),
          [TURRET.rocket](r, e) {
            r.light(e.x, e.y, 280, FIRE, 0.12);
            r.emit({ tex: r.atlas.glow, x: e.x, y: e.y, life: 0.09, size: 0.6, tint: 0xffc070, glow: true });
            // Smoke out of the back of the tube
            for (let i = 0; i < 6; i++) { const a = e.a + Math.PI + rnd(-0.35, 0.35), v = rnd(60, 190); r.emit({ tex: r.atlas.smoke, x: e.x - Math.cos(e.a) * 34, y: e.y - Math.sin(e.a) * 34, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(0.35, 0.6), size: 0.28, grow: 1, alpha: 0.45, tint: 0xd8d4cc, drag: 5 }); }
          },
        },
        sounds: {
          used: effect('special', 1, (s) => { s.knock([150, 380, 760], 0.14, 0.8); s.knock([210, 520], 0.1, 0.6, 0.16); s.click(1500, 0.5, 0.3); s.click(1100, 0.5, 0.36); s.thump(105, 48, 0.3, 0.8, 0.3); s.ring(700, 0.4, 0.06, 0.36, PLATE); }, { room: 'near' }),
        },
        formSounds: {
          [TURRET.rocket]: effect('gun', 0.7, (s) => { s.driven(2.5, 0.8, (d) => { d.thump(260, 80, 0.16, 1); d.burst(0.08, 0.7, 'lowpass', 2200, 400, 0.8); }); s.burst(0.6, 0.5, 'bandpass', 700, 2400, 0.8, 0.03, 0.06); }, { room: 'near' }),
        },
      },
      {
        units: {
          turret(r, u, x, y) {
            // Only locally known how far it is charged, the ring turns all the time
            const A = r.atlas, { shiver, tint } = wear(r, u, x, y);
            r.things.put(A.extra.stormBase!, x, y, 0, 1, 1, tint);
            r.things.put(A.extra.stormCoil!, x, y, r.time * 1.8 + u.id + shiver, 1, 1, tint);
            dents(r, u, x, y, 0);
            const beat = 0.75 + 0.25 * Math.sin(r.time * 6 + u.id);
            r.glow.put(A.glow, x, y, 0, 0.42 * beat, 0.42 * beat, BOLT, 0.9);
            r.glow.put(A.ring, x, y, 0, 0.44, 0.44, BOLT, 0.28 * beat);
            r.lights.put(A.glow, x, y, 0, 3.8, 3.8, 0xa8e0ff, 0.55 * beat);
            if (Math.random() < 0.3) crackle(r, x, y, 24);
          },
        },
        forms: {
          [TURRET.build]: built(BOLT, 1.2),
          // It draws breath: light runs together in the coil
          [TURRET.charge](r, e) {
            r.emit({ tex: r.atlas.ring, x: e.x, y: e.y, life: 0.34, size: 0.95, grow: -2.4, tint: BOLT, glow: true, drag: 0 });
            for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; r.emit({ x: e.x + Math.cos(a) * 46, y: e.y + Math.sin(a) * 46, vx: -Math.cos(a) * 130, vy: -Math.sin(a) * 130, life: 0.33, size: 0.35, tint: 0xd8f6ff, glow: true, drag: 0 }); }
          },
          [TURRET.zap](r, e) {
            r.light(e.x, e.y, 420, BOLT, 0.16);
            r.emit({ tex: r.atlas.glow, x: e.x, y: e.y, life: 0.13, size: 1.1, tint: 0xd8f6ff, glow: true });
          },
        },
        sounds: {
          used: effect('special', 1.1, (s) => { s.knock([170, 400, 820], 0.12, 0.7); s.tone('sawtooth', 90, 360, 0.6, 0.12, 0.14, { attack: 0.1 }); s.tone('sine', 420, 1260, 0.7, 0.14, 0.14, { attack: 0.1, fm: [2.4, 0.6] }); s.grains(8, 0.4, 0.3, 3000, 7000, 0.3); }, { room: 'near' }),
        },
        formSounds: {
          [TURRET.charge]: effect('skill', 0.42, (s) => { s.tone('sine', 380, 1500, 0.38, 0.3, 0, { attack: 0.1, fm: [1.5, 0.4] }); s.grains(5, 0.3, 0.14, 4000, 8000); }, { trim: -7 }),
          [TURRET.zap]: effect('heavy', 0.6, (s) => { s.crack(0.8, 3600, 0, 0.008); s.driven(5, 0.7, (d) => { d.burst(0.16, 1, 'bandpass', 3400, 700, 0.6); d.tone('sawtooth', 190, 62, 0.2, 0.6); }); s.grains(12, 0.35, 0.3, 2800, 8000, 0.04); }, { room: 'far', trim: -3 }),
        },
      },
      {
        units: {
          turret(r, u, x, y) {
            const A = r.atlas, { shiver, tint } = wear(r, u, x, y), a = u.face + shiver, on = !!((u.state ?? 0) & BLAZING), beat = 0.7 + 0.3 * Math.sin(r.time * 3.4 + u.id);
            r.shadows.put(A.shadow, x + 5, y + 8, 0, 1.25);
            r.things.put(A.extra.bastionBase!, x, y, 0, 1, 1, tint);
            r.things.put(A.extra.bastionGun!, x, y, a, 1, 1, tint);
            dents(r, u, x, y, a);
            r.glow.put(A.glow, x - Math.cos(a) * 4, y - Math.sin(a) * 4, 0, 0.36 * beat, 0.36 * beat, TEAL, 0.9);
            for (let i = 0; i < 4; i++) { const c = (i / 4) * Math.PI * 2 + 0.785; r.glow.put(A.glow, x + Math.cos(c) * 21, y + Math.sin(c) * 21, 0, 0.16, 0.16, TEAL, beat); }
            r.lights.put(A.glow, x, y, 0, 4.8, 4.8, 0xc8fff0, 0.6);
            if (on) flames(r, u, x, y, towerFlames(5), 30);
          },
        },
        forms: {
          [TURRET.build]: built(TEAL, 1.7),
          [TURRET.gun](r, e) {
            r.light(e.x, e.y, 200, TEAL, 0.06);
            r.emit({ tex: r.atlas.glow, x: e.x, y: e.y, life: 0.05, size: 0.4, tint: 0xc8fff0, glow: true });
          },
        },
        sounds: {
          // Everything folds out one after the other, and it locks with a chord
          used: effect('special', 1.7, (s) => {
            for (const [i, f] of [150, 190, 240].entries()) s.knock([f, f * 2.4, f * 4.9], 0.13, 0.8, i * 0.15);
            s.driven(2.5, 0.8, (d) => d.thump(125, 40, 0.4, 1.3, 0.46, 0.08));
            for (const f of [196, 293.7, 392, 587.3]) s.tone('triangle', f, f, 1.1, 0.13, 0.5, { attack: 0.03 });
            s.ring(520, 0.8, 0.1, 0.46, PLATE);
          }, { room: 'far' }),
        },
        formSounds: {
          [TURRET.gun]: effect('rapid', 0.16, (s) => { s.crack(0.35, 3000); s.driven(2.6, 0.7, (d) => { d.burst(0.07, 1, 'lowpass', 5200, 900, 0.9); d.thump(330, 150, 0.07, 1); }); s.tone('sine', 1700, 900, 0.08, 0.12); }, { gate: 60, trim: -2 }),
        },
      },
    ],
  },
};
