import { circle, rr, shade } from '../draw';
import type { Look } from './types';

export const necromancer: Look = {
  character: { build: [13, 15, 0], head: (g) => { circle(g, -1, 0, 11, shade(g, 14, '#4b3a66', '#1c1429'), 1.6); circle(g, 3, 0, 6.5, '#e6e0cc', 1); for (const s of [-1, 1]) circle(g, 5, s * 2.8, 1.7, '#6cffb0'); } },
  weapons: {
    wand: (g) => { rr(g, -4, -1.5, 24, 3, 1.4, '#e6dcc3'); circle(g, 21, 0, 3.6, '#6cffb0', 1); },
    skullstaff: (g) => { rr(g, -10, -1.7, 38, 3.4, 1.4, '#4a3425'); circle(g, 30, 0, 6, '#e6dcc3', 1.2); for (const s of [-1, 1]) circle(g, 32, s * 2.4, 1.4, '#6cffb0'); },
  },
  textures: {
    skeleton: [44, 40, (g) => { rr(g, -5, -11, 7, 22, 3, '#d9d2bd'); for (const s of [-1, 1]) rr(g, 0, s * 9 - 1.4, 15, 2.8, 1.2, '#efe8d3'); circle(g, 1, 0, 7, '#efe8d3', 1.3); for (const s of [-1, 1]) circle(g, 4.6, s * 2.6, 1.6, '#23303a'); }],
  },
  units: {
    skeleton(r, u, x, y) { r.things.put(r.atlas.extra.skeleton!, x, y, u.face); },
  },
};
