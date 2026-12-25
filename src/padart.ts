/**
 * Controllers as drawings, with everything on them that can light up: dark outline, flat colours, light from the top left,
 * see docs/icon-style.md. They are drawn here and not in tools/icons because each part has to react.
 * [data-b]: a button, [data-stick]: the part of a stick that moves, [data-fill]: how far a trigger is pulled.
 */
import { icon } from './icons';
import { KEY_SIGNS } from './input';
import { escape } from './markup';
import type { Family, Model, PadButton, Profile } from './pads';

type Point = readonly [x: number, y: number];
interface Shape {
  body: string;
  colours: readonly [light: string, base: string, shadow: string];
  left: Point; right?: Point; cross?: Point; face: Point;
  back: Point; start: Point; home: Point; extra?: Point;
  more?: string;
}
const INK = '#120e18';
/** The ramps gun, steel, bone and red of tools/icons/kit.py */
const DARK = ['#77839a', '#4b5468', '#2e3246'] as const, LIGHT = ['#ffffff', '#d5d3d0', '#aaa5b4'] as const;
const PANEL = `fill="#2e3246" stroke="${INK}" stroke-width="4"`;

/** Xbox and Nintendo: left stick above, d-pad below. PlayStation: both sticks below. */
const SHAPES: Record<Family, Shape> = {
  xbox: {
    body: 'M86 60C118 48 242 48 274 60C306 68 326 116 338 172C346 218 312 238 288 212C270 192 258 182 236 182H124C102 182 90 192 72 212C48 238 14 218 22 172C34 116 54 68 86 60Z',
    colours: DARK, left: [92, 100], right: [218, 146], cross: [142, 146], face: [264, 100], back: [148, 96], start: [212, 96], home: [180, 68], extra: [180, 100],
  },
  playstation: {
    body: 'M92 60C112 52 248 52 268 60C302 68 320 124 334 186C341 230 306 240 290 208C278 186 264 180 240 180H120C96 180 82 186 70 208C54 240 19 230 26 186C40 124 58 68 92 60Z',
    colours: LIGHT, left: [130, 152], right: [230, 152], cross: [94, 104], face: [266, 106], back: [126, 69], start: [234, 69], home: [180, 158], extra: [180, 92],
    more: `<path d="M142 66H218L212 118H148Z" ${PANEL}/>`,
  },
  nintendo: {
    body: 'M82 62C118 53 242 53 278 62C308 70 320 112 329 164C337 212 312 232 290 208C274 192 262 187 240 187H120C98 187 86 192 70 208C48 232 23 212 31 164C40 112 52 70 82 62Z',
    colours: DARK, left: [88, 104], right: [222, 148], cross: [138, 148], face: [264, 106], back: [140, 76], start: [220, 76], home: [200, 92], extra: [160, 92],
  },
};
const PAIR: Shape = {
  body: 'M136 56H88C58 56 44 80 44 106V178C44 206 58 230 88 230H136ZM224 56H272C302 56 316 80 316 106V178C316 206 302 230 272 230H224Z',
  colours: ['#ff8463', '#dc4031', '#97233a'], left: [90, 104], right: [270, 170], cross: [90, 170], face: [270, 104], back: [122, 72], start: [238, 72], home: [238, 210], extra: [122, 210],
  more: `<path d="M140 62H220V226H140Z" ${PANEL}/>`,
};
/** Held sideways */
const SINGLE: Shape = {
  body: 'M92 72H268C306 72 326 98 326 134S306 196 268 196H92C54 196 34 170 34 134S54 72 92 72Z',
  colours: ['#8fcbff', '#4a90e2', '#2d579f'], left: [104, 134], face: [246, 134], back: [58, 134], start: [180, 98], home: [180, 170],
};
const OWN: Partial<Record<Model, Shape>> = { joyconPair: PAIR, joyconLeft: SINGLE, joyconRight: SINGLE };

const text = (x: number, y: number, size: number, s: string, cls = '') => `<text x="${x}" y="${y}" font-size="${size}" class="${cls}">${escape(s)}</text>`;
/** What is printed on it, around this point */
function print(x: number, y: number, size: number, label: string): string {
  const sign = KEY_SIGNS[label];
  if (!sign) return text(x, y + size * 0.36, size, label);
  const d = size * 0.95;
  return icon('ui', sign).replace('class="icon sign"', `class="mark" x="${x - d / 2}" y="${y - d / 2}" width="${d}" height="${d}"`);
}
const part = (k: PadButton, inner: string) => `<g data-b="${k}">${inner}</g>`;
const round = (k: PadButton, [x, y]: Point, r: number, label: string) => part(k, `<circle cx="${x}" cy="${y}" r="${r}"/>${print(x, y, r * 1.15, label)}`);
/** Small ones: a word does not fit on them and stands below */
const small = (k: PadButton, [x, y]: Point, label: string) => (label.length < 2 ? round(k, [x, y], 9, label) : part(k, `<rect x="${x - 10}" y="${y - 5}" width="20" height="10" rx="5"/>${text(x, y + 17, 10, label, 'word')}`));

/** The d-pad: four arms around a middle */
function cross([x, y]: Point): string {
  const arm = (k: PadButton, path: string) => part(k, `<path d="${path}"/>`);
  return `<path d="M${x - 11} ${y - 31}h22v20h20v22h-20v20h-22v-20h-20v-22h20Z" ${PANEL}/>${arm('Up', `M${x - 9} ${y - 29}h18v18l-9 8l-9 -8Z`)}${arm('Down', `M${x - 9} ${y + 29}h18v-18l-9 -8l-9 8Z`)}${
    arm('Left', `M${x - 29} ${y - 9}v18h18l8 -9l-8 -9Z`)}${arm('Right', `M${x + 29} ${y - 9}v18h-18l-8 -9l8 -9Z`)}`;
}
/** How far the drawn stick moves when pushed all the way */
export const TRAVEL = 15;
/** The same for the dot on top, which shows exactly where the stick is */
export const REACH = 26;
/** dead: how much of the way does nothing */
const stick = (side: 'l' | 'r', k: PadButton, [x, y]: Point, dead: number) => `<circle cx="${x}" cy="${y}" r="28" ${PANEL}/><g data-stick="${side}"><g data-b="${k}"><circle cx="${x}" cy="${y}" r="17"/></g></g>
  <circle cx="${x}" cy="${y}" r="${REACH * dead}" class="dead"/><circle cx="${x}" cy="${y}" r="2.5" class="spot" data-stick="${side}"/>`;
/** The body hides the lower part of the upper buttons */
const SHOULDER = 43;
function shoulder(k: PadButton, x: number, y: number, w: number, h: number, label: string, fills = false, middle = y + h / 2): string {
  return part(k, `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/>${fills ? `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="6" class="fill" data-fill="${k}"/>` : ''}${print(x + w / 2, middle, 14, label)}`);
}

export function drawPad(p: Profile, dead: { walk: number; aim: number }): string {
  const s = OWN[p.model] ?? SHAPES[p.family], { labels } = p, has = (k: PadButton) => !p.missing.includes(k), [light, base, shadow] = s.colours, [x, y] = s.face, gap = 23;
  const body = (attributes: string) => `<path d="${s.body}" ${attributes}/>`;
  return `<svg class="pad-art" viewBox="0 0 360 240" aria-hidden="true">
    ${has('LT') ? shoulder('LT', 62, 3, 78, 26, labels.LT, true) : ''}${has('RT') ? shoulder('RT', 220, 3, 78, 26, labels.RT, true) : ''}
    ${shoulder('LB', 56, 33, 92, 36, labels.LB, false, SHOULDER)}${shoulder('RB', 212, 33, 92, 36, labels.RB, false, SHOULDER)}
    ${body(`fill="${shadow}" stroke="${INK}" stroke-width="9" stroke-linejoin="round"`)}${body(`fill="${light}" transform="translate(3 2) scale(.975)"`)}${body(`fill="${base}" transform="translate(6 6) scale(.965)"`)}
    ${s.more ?? ''}${s.cross ? cross(s.cross) : ''}${stick('l', 'L3', s.left, dead.walk)}${s.right ? stick('r', 'R3', s.right, dead.aim) : ''}
    ${round('Y', [x, y - gap], 13, labels.Y)}${round('X', [x - gap, y], 13, labels.X)}${round('B', [x + gap, y], 13, labels.B)}${round('A', [x, y + gap], 13, labels.A)}
    ${small('Back', s.back, labels.Back)}${small('Start', s.start, labels.Start)}${small('Home', s.home, labels.Home)}${s.extra && has('Extra') ? small('Extra', s.extra, labels.Extra) : ''}
  </svg>`;
}
