import { circle, rr, shade } from '../draw';
import type { Look } from './types';

export const knight: Look = {
  character: { build: [16, 17, 0], head: (g) => { circle(g, 0, 0, 10, shade(g, 13, '#dfe6f0', '#6b7585'), 1.6); rr(g, 3, -7, 3.5, 14, 1, '#141821', undefined, 1); rr(g, -9, -1.5, 14, 3, 1, '#c33a35', undefined, 0.9); } },
  weapons: {
    sword: (g) => { rr(g, -5, -1.6, 9, 3.2, 1.2, '#5b3a22'); rr(g, 4, -6, 3, 12, 1, '#d7b04a'); rr(g, 7, -2.4, 36, 4.8, 1.6, '#cfd8e4'); },
    buckler: (g) => { circle(g, 4, 0, 9, '#8a5a30', 1.6); circle(g, 4, 0, 3.4, '#c9d2de', 1); },
    kite: (g) => { rr(g, 1, -13, 6, 26, 3, '#3f63b5'); rr(g, 2.5, -13, 3, 26, 1, '#e8c65a', '', 0); },
    tower: (g) => { rr(g, 0, -14.5, 8, 29, 2, '#707b8c', undefined, 1.8); rr(g, 2.5, -11, 3, 22, 1, '#c33a35', '', 0); },
  },
};
