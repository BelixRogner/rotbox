import { effect } from '../../voices';
import { DEFIB, REVIVE, reviveSeconds } from '../../sim/content';
import { fallen, patient } from '../../sim/kits/medic';
import { t } from '../../i18n';
import { ARM, circle, eyes, face, rr, type Ctx } from '../draw';
import type { Renderer } from '../renderer';
import { addBolt, charge } from '../shock';
import type { Look } from './types';

const HEAL = 0x5dff9a, SPARK = 0x9fe4ff, ALARM = 0xff4a3a, RED = '#d8222e', LIMP = 0x8a8f9a;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

function cross(g: Ctx, x: number, y: number, r: number, fill = RED): void {
  rr(g, x - r, y - r * 0.36, r * 2, r * 0.72, 0.6, fill, '', 0);
  rr(g, x - r * 0.36, y - r, r * 0.72, r * 2, 0.6, fill, '', 0);
}
/** A helmet with a cross on top, and the satchel that hangs at the back */
function head(g: Ctx): void {
  rr(g, -20, -8, 9, 16, 2.5, '#f2f4f7');
  cross(g, -15.5, 0, 3.4);
  face(g);
  eyes(g);
  circle(g, -1.5, 0, 8.6, '#f4f6f9', 1.5);
  cross(g, -1.5, 0, 5);
}

/** The arm of somebody on the ground, stretched out and a little bent. side: 1 = right, -1 = left */
function stretched(r: Renderer, x: number, y: number, face: number, side: number, shoulder: number): void {
  const A = r.atlas, upper = face + side * 1.15, fore = face + side * 0.45, ax = 4 / (ARM + 8);
  const sx = x - Math.sin(face) * shoulder * side, sy = y + Math.cos(face) * shoulder * side;
  const ex = sx + Math.cos(upper) * ARM, ey = sy + Math.sin(upper) * ARM;
  r.things.put(A.arm, sx, sy, upper, 1, 1, LIMP, 1, ax);
  r.things.put(A.arm, ex, ey, fore, 1, 1, LIMP, 1, ax);
  r.things.put(A.hand, ex + Math.cos(fore) * ARM, ey + Math.sin(fore) * ARM, 0, 1, 1, 0x9aa0aa);
}

/** Jagged sparks between two places */
function arc(r: Renderer, x0: number, y0: number, x1: number, y1: number, alpha: number): void {
  r.hud.moveTo(x0, y0);
  for (let i = 1; i < 5; i++) r.hud.lineTo(x0 + ((x1 - x0) * i) / 5 + rand(-6, 6), y0 + ((y1 - y0) * i) / 5 + rand(-6, 6));
  r.hud.lineTo(x1, y1).stroke({ width: 2, color: SPARK, alpha });
}

export const medic: Look = {
  character: { build: [13, 14, 0], head },
  textures: {
    medicPack: [32, 28, (g) => {
      rr(g, -4, -11.5, 8, 5, 2, '#5a616d');
      rr(g, -12, -8, 24, 17, 3.5, '#f4f6f9');
      cross(g, 0, 0.5, 5.6);
    }],
  },
  abilities: {
    medpack(r, e) { for (let i = 0; i < 4; i++) r.dust(e.x, e.y); },
    defib(r, e, p) {
      // The pads are slammed together: a flash in front and sparks where the bolt goes
      const A = r.atlas, x = e.x + Math.cos(p.face) * 20, y = e.y + Math.sin(p.face) * 20;
      r.shake = Math.min(14, r.shake + 6);
      r.light(x, y, 700, SPARK, 0.3);
      r.emit({ tex: A.glow, x, y, life: 0.12, size: 0.85, tint: SPARK, glow: true });
      r.emit({ tex: A.ring, x, y, life: 0.16, size: 0.15, grow: 4, tint: SPARK, glow: true });
      for (let i = 0; i < 22; i++) { const a = p.face + rand(-DEFIB.angle, DEFIB.angle), v = rand(200, 800); r.emit({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.12, 0.28), size: rand(0.25, 0.5), tint: SPARK, glow: true, drag: 5 }); }
    },
  },
  sounds: {
    // A bag drops, its buckle clicks
    medpack: effect('skill', 0.4, (s) => {
      s.burst(0.1, 0.6, 'lowpass', 900, 220, 0.8); s.thump(160, 90, 0.09, 0.5); s.click(2100, 0.25, 0.07);
      for (const [i, f] of [523, 698].entries()) s.tone('sine', f, f, 0.24, 0.22, 0.08 + i * 0.07, { attack: 0.005, fm: [3.93, 0.25] });
    }, { trim: -4 }),
    // The charge whines up for a moment, then all of it at once, and the crackle of the bolt running on
    defib: effect('special', 0.75, (s) => {
      s.tone('sine', 900, 2300, 0.09, 0.12, 0, { attack: 0.05 });
      s.driven(5, 0.6, (d) => { d.tone('sawtooth', 110, 58, 0.26, 0.6, 0.08, { fm: [7.3, 3] }); d.burst(0.12, 0.6, 'bandpass', 3600, 1300, 0.8, 0.08); });
      s.thump(150, 62, 0.26, 1.1, 0.085); s.grains(9, 0.35, 0.3, 1700, 4200, 0.16, 3, 0.012);
    }, { room: 'near' }),
  },
  zones: {
    medpack(r, z) {
      const A = r.atlas, left = Math.min(1, z.life / 3), beat = 0.5 + 0.5 * Math.sin(r.time * 4);
      r.shadows.put(A.shadow, z.x + 3, z.y + 5, 0, 0.6);
      r.things.put(A.extra.medicPack!, z.x, z.y, 0, 1, 1, 0xffffff, z.life > 3 || r.time % 0.3 < 0.2 ? 1 : 0.45);
      r.glow.put(A.glow, z.x, z.y, 0, 0.6 + 0.1 * beat, undefined, HEAL, 0.25 * left);
      r.lights.put(A.glow, z.x, z.y, 0, 2.4, 2.4, 0xb8ffd0, 0.6 * left);
    },
  },
  events(r, sim, e) {
    const A = r.atlas;
    switch (e.t) {
      case 'bolt': addBolt(r, e); charge(sim, e, r.time); return;
      case 'healed': {
        const p = sim.players[e.player]!;
        r.label(`+${Math.round(e.hp)}`, p.x, p.y - 12, HEAL, 22);
        for (let i = 0; i < 8; i++) r.emit({ tex: A.glow, x: p.x + rand(-14, 14), y: p.y + rand(-10, 10), vy: rand(-80, -30), life: rand(0.4, 0.7), size: rand(0.12, 0.25), tint: HEAL, glow: true });
        return;
      }
      case 'revived': {
        const p = sim.players[e.player]!;
        r.label(t.hud.revived, p.x, p.y - 26, HEAL, 24);
        r.light(p.x, p.y, 700, HEAL, 0.6);
        r.emit({ tex: A.ring, x: p.x, y: p.y, life: 0.5, size: 0.3, grow: 4, tint: HEAL, glow: true });
        for (let i = 0; i < 18; i++) r.emit({ tex: A.glow, x: p.x + rand(-18, 18), y: p.y + rand(-14, 14), vy: rand(-170, -50), life: rand(0.5, 1), size: rand(0.12, 0.3), tint: HEAL, glow: true });
      }
    }
  },
  frame(r, sim, p, _v, x, y) {
    const A = r.atlas, down = fallen(sim, p), own = r.isOwn(p), chosen = p.mend > 0 ? patient(sim, p) : null;
    // One medic is enough to draw those who are down
    const first = sim.players.find((o) => o.alive && o.char === 'medic' && o.team === p.team) === p;
    for (const o of down) {
      if (first) {
        const { body, head: top, shoulder } = A.characters[o.char];
        for (const side of [1, -1]) stretched(r, o.x, o.y, o.face, side, shoulder);
        r.things.put(body, o.x, o.y, o.face, 1, 1, LIMP);
        r.things.put(top, o.x + Math.cos(o.face) * 4, o.y + Math.sin(o.face) * 4, o.face + 0.7, 1, 1, 0x9aa0aa);
        r.glow.put(A.glow, o.x, o.y, 0, 0.9, 0.9, ALARM, 0.18 + 0.12 * Math.sin(r.time * 4));
        r.lights.put(A.glow, o.x, o.y, 0, 3, 3, 0xffc0b0, 0.6);
      }
      if (!own) continue;
      const d = Math.hypot(o.x - x, o.y - y), a = Math.atan2(o.y - y, o.x - x);
      // From inside this circle they can be revived, green once that works right now
      if (d < 260) r.hud.circle(o.x, o.y, REVIVE.reach).stroke({ width: 2, color: d <= REVIVE.reach && p.mendCd <= 0 ? HEAL : ALARM, alpha: 0.55 });
      if (d <= 150) continue;
      const at = (l: number, off: number) => [x + Math.cos(a) * 44 + Math.cos(a + off) * l, y + Math.sin(a) * 44 + Math.sin(a + off) * l] as const;
      r.hud.poly([...at(9, 0), ...at(8, 2.4), ...at(8, -2.4)]).fill({ color: ALARM, alpha: 0.9 });
    }
    if (!chosen) return;
    const done = Math.min(0.9999, p.mend / reviveSeconds(p.abilities[1].tier)), from = -Math.PI / 2;
    r.hud.circle(chosen.x, chosen.y, 26).stroke({ width: 6, color: 0x000000, alpha: 0.5 });
    r.hud.moveTo(chosen.x, chosen.y - 26).arc(chosen.x, chosen.y, 26, from, from + Math.PI * 2 * done).stroke({ width: 5, color: HEAL, alpha: 0.95 });
    // A jolt every now and then
    if (r.time % 0.8 < 0.14) {
      arc(r, x + Math.cos(p.face) * 14, y + Math.sin(p.face) * 14, chosen.x, chosen.y, 0.95);
      r.glow.put(A.glow, chosen.x, chosen.y, 0, 0.8, 0.8, SPARK, 0.8);
    }
  },
};
