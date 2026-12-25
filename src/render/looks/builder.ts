import { circle, eyes, face, rr, shade } from '../draw';
import type { Look } from './types';

export const builder: Look = {
  character: { build: [16, 16, 8], head: (g) => { face(g); eyes(g); circle(g, -0.5, 0, 9.8, shade(g, 13, '#ffb04a', '#d2601a'), 1.5); rr(g, 6, -6, 4, 12, 2, '#ff8a2a', undefined, 1); } },
  weapons: {
    hammer: (g) => { rr(g, -4, -1.8, 26, 3.6, 1.4, '#9a6a3a'); rr(g, 20, -8, 6, 14, 1.4, '#6b7585'); rr(g, 21, 5, 4, 5, 1, '#8a95a5'); },
  },
  textures: {
    spike: [14, 14, (g) => { g.beginPath(); g.moveTo(-5, 4); g.lineTo(0, -6); g.lineTo(5, 4); g.closePath(); g.fillStyle = '#c3ccd8'; g.fill(); g.lineWidth = 1; g.strokeStyle = '#14181d'; g.stroke(); }],
    wall: [52, 52, (g) => { rr(g, -22, -22, 44, 44, 3, '#8b7b6b', undefined, 2); for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) rr(g, -21 + x * 21 + (y % 2 ? 4 : 0), -20.5 + y * 10.4, y % 2 && x ? 15 : 19, 9, 1.5, y % 2 ? '#b0613f' : '#a5553a', undefined, 0.9); }],
  },
  units: {
    wall(r, _, x, y) { r.things.put(r.atlas.extra.wall!, x, y, 0); },
  },
};
