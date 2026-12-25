import { circle, rr, shade } from '../draw';
import type { Look } from './types';

export const vampire: Look = {
  character: { build: [13, 16, 0], head: (g) => { for (const s of [-1, 1]) { g.save(); g.translate(-6, s * 6); g.rotate(s * 0.5); rr(g, -8, -3, 13, 6, 2, '#8d1420', undefined, 1); g.restore(); } rr(g, -8.5, -8.5, 17, 17, 4, shade(g, 13, '#eee6ea', '#a897a8')); rr(g, -8, -8, 9, 16, 3.4, '#17131d', '', 0); for (const s of [-1, 1]) circle(g, 5.6, s * 3.6, 1.5, '#ff2030'); } },
  weapons: {
    claws: (g) => { for (const y of [-6, -2, 2, 6]) { g.beginPath(); g.moveTo(2, y - 1.3); g.lineTo(15, y); g.lineTo(2, y + 1.3); g.closePath(); g.fillStyle = '#e9e2ea'; g.fill(); g.lineWidth = 0.8; g.strokeStyle = '#1a1220'; g.stroke(); } },
  },
};
