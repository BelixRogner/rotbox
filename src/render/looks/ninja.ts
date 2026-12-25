import { circle, rr } from '../draw';
import type { Look } from './types';

export const ninja: Look = {
  weapons: {
    shuriken: (g) => { for (let i = 0; i < 4; i++) { g.save(); g.translate(6, 0); g.rotate(i * 1.571); rr(g, 0, -1.6, 8, 3.2, 1.4, '#cfd8e4', undefined, 0.9); g.restore(); } circle(g, 6, 0, 1.8, '#22262e'); },
    kunai: (g) => { rr(g, -3, -1.3, 9, 2.6, 1, '#2b2f3a'); rr(g, 6, -2.6, 13, 5.2, 2.4, '#cfd8e4'); },
  },
  textures: {
    decoy: [40, 40, (g) => { circle(g, 0, 0, 14, 'rgba(80,70,130,.8)', 1.5); circle(g, 3, 0, 8, '#1a1d29', 1); }],
  },
  units: {
    decoy(r, u, x, y) { r.things.put(r.atlas.extra.decoy!, x, y, u.face); },
  },
};
