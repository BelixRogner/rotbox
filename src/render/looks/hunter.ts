import { circle, eyes, face, rr, shade } from '../draw';
import type { Look } from './types';

export const hunter: Look = {
  character: { build: [13, 14, 7], head: (g) => { face(g, '#5b3a22'); eyes(g); circle(g, -1, 0, 9.6, shade(g, 13, '#5f8a4a', '#2c4a26'), 1.5); g.save(); g.rotate(2.6); rr(g, 2, -1.4, 15, 2.8, 1.4, '#d8483d', undefined, 0.8); g.restore(); } },
  weapons: {
    bow: (g) => { g.lineWidth = 3; g.strokeStyle = '#8a5a30'; g.beginPath(); g.arc(-2, 0, 14, -1.25, 1.25); g.stroke(); g.lineWidth = 1; g.strokeStyle = '#e9e4d4'; g.beginPath(); g.moveTo(2.4, -13); g.lineTo(2.4, 13); g.stroke(); },
    crossbow: (g) => { rr(g, -8, -2.4, 30, 4.8, 1.6, '#6b4526'); rr(g, 15, -13, 3.4, 26, 1.6, '#7f8a9a'); },
  },
  textures: {
    dog: [48, 28, (g) => { rr(g, -20, -1.6, 9, 3.2, 1.4, '#8a5a30', undefined, 1); rr(g, -13, -6, 23, 12, 5.5, '#a06a38'); circle(g, 11, 0, 6, '#b57c46', 1.3); rr(g, 14, -2.6, 7, 5.2, 2, '#c99660', undefined, 1); for (const s of [-1, 1]) rr(g, 6, s * 6 - 1.8, 6, 3.6, 1.6, '#6b4322', undefined, 0.9); }],
  },
  units: {
    dog(r, u, x, y) { r.things.put(r.atlas.extra.dog!, x, y, u.face); },
  },
};
