import { circle, rr, shade } from '../draw';
import type { Look } from './types';

export const pyro: Look = {
  character: { build: [14, 15, 9], head: (g) => { circle(g, 0, 0, 10, shade(g, 13, '#7a4a2a', '#33190c'), 1.6); for (const s of [-1, 1]) circle(g, 5, s * 4, 3.2, '#ffb52e', 1.2); rr(g, 6.5, -2.2, 6, 4.4, 1.6, '#4d5560', undefined, 1); } },
  weapons: {
    torch: (g) => { rr(g, -4, -1.8, 23, 3.6, 1.4, '#6b4526'); circle(g, 22, 0, 5.6, '#ff8a2a', 1); circle(g, 23, 0, 3, '#ffe27a'); },
    flaregun: (g) => { rr(g, 0, -3.5, 15, 7, 2, '#ff6a2a'); rr(g, 12, -4.4, 5, 8.8, 1.4, '#3a414c'); },
  },
};
