import { unit } from '../../sim/content';
import { PLATE } from '../../synth';
import { effect } from '../../voices';
import { circle, rr } from '../draw';
import type { Look } from './types';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** The tinkerer's turret. The spring plate is in src/render/levels/springplate.ts. The character itself is drawn in atlas.ts. */
export const engineer: Look = {
  sounds: {
    // Slammed onto the ground, and the spring in it lets go
    springplate: effect('special', 0.7, (s) => {
      s.driven(2.6, 0.8, (d) => { d.thump(170, 52, 0.22, 1); d.burst(0.14, 0.7, 'lowpass', 2200, 220, 0.8); });
      s.ring(430, 0.45, 0.16, 0, PLATE);
      s.tone('triangle', 420, 130, 0.42, 0.3, 0.03, { fm: [0.5, 2.4] });
      s.burst(0.35, 0.3, 'bandpass', 500, 1900, 0.8, 0.04, 0.06);
    }, { room: 'near', trim: -1 }),
  },
  textures: {
    // Torn plates, a hole and bare wires
    turretDents: [44, 44, (g) => {
      g.strokeStyle = '#14100c'; g.lineWidth = 1.8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-9, -6); g.lineTo(-3, -1); g.lineTo(-5, 3); g.lineTo(1, 7); g.stroke();
      circle(g, -4, 4, 3.4, '#1a1512');
      g.strokeStyle = '#ff5a3a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-4, 4); g.quadraticCurveTo(-13, 5, -12, 12); g.stroke();
      g.strokeStyle = '#59c8ff'; g.beginPath(); g.moveTo(-3, 5); g.quadraticCurveTo(-5, 13, -1, 14); g.stroke();
      rr(g, 1, -9, 6, 4, 1, '#3a3028', '', 0);
    }],
  },
  broken: {
    // Worn out: the spring jumps out of it
    springplate(r, e) {
      for (let i = 0; i < 7; i++) r.emit({ x: e.x, y: e.y, vx: rnd(-190, 190), vy: rnd(-190, 190), life: rnd(0.15, 0.35), size: rnd(0.25, 0.4), tint: 0xffd060, glow: true });
      r.emit({ tex: r.atlas.extra.plateSpring!, x: e.x, y: e.y, vx: rnd(-90, 90), vy: -150, vr: 9, life: 0.7, size: 1, drag: 1 });
      for (let i = 0; i < 4; i++) r.dust(e.x, e.y);
    },
  },
  units: {
    turret(r, u, x, y) {
      const A = r.atlas, left = u.hp / u.max, hurt = left < 0.66, dying = left < 0.33;
      // Almost broken it rattles and hangs
      const shiver = dying ? Math.sin(r.time * 43 + u.id) * 0.09 : 0;
      r.things.put(A.turretBase, x, y, 0, 1, 1, dying ? 0x9a8a80 : 0xffffff);
      r.things.put(A.turretGun, x, y, u.face + shiver, 1, 1, dying ? 0xb08878 : hurt ? 0xd8c0a8 : 0xffffff);
      if (hurt) r.things.put(A.extra.turretDents!, x, y, u.face + shiver);
      r.lights.put(A.glow, x, y, 0, 3.4, 3.4, dying ? 0xff7a40 : 0xffd890, dying ? 0.3 + 0.3 * Math.random() : 0.5);
      if (dying && r.time % 0.5 < 0.25) r.glow.put(A.glow, x, y, 0, 0.3, 0.3, 0xff2010, 0.9);
      if (dying && Math.random() < 0.25) r.emit({ tex: A.smoke, x: x + rnd(-5, 5), y: y + rnd(-5, 5), vx: rnd(-8, 16), vy: rnd(-48, -24), life: rnd(0.7, 1.3), size: rnd(0.35, 0.55), grow: 1.1, tint: 0x4a4a50, alpha: 0.75, drag: 0.5 });
      if (hurt && Math.random() < (dying ? 0.09 : 0.025)) for (let i = 0; i < 4; i++) r.emit({ x, y, vx: rnd(-160, 160), vy: rnd(-160, 160), life: rnd(0.1, 0.22), size: 0.3, tint: 0xffd060, glow: true });
    },
  },
  // How many of the two turrets are out: a small lamp for each behind the back
  frame(r, sim, p, _v, x, y) {
    if (!r.isOwn(p) || !p.abilities.some((a) => a.id === 'turret')) return;
    const limit = unit('turret').limit, out = sim.units.filter((u) => u.owner === p.id && u.kind === 'turret').length;
    for (let i = 0; i < limit; i++) {
      const at = x + (i - (limit - 1) / 2) * 9;
      r.fxBatch.put(r.atlas.dot, at, y + 27, 0, 1.3, 1.3, 0x101216, 0.85);
      r.fxBatch.put(r.atlas.dot, at, y + 27, 0, 0.8, 0.8, i < out ? 0xffc23a : 0x4a505a, 1);
    }
  },
};
