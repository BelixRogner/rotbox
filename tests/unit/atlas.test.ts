import { expect, it, vi } from 'vitest';

interface Frame { x: number; y: number; w: number; h: number }
const frames: Frame[] = [];
// All of Pixi in one file: reading its thousand single ones takes up to half a minute on a busy machine
vi.mock('pixi.js', async () => ({
  ...(await vi.importActual<object>('../../node_modules/pixi.js/dist/pixi.mjs')),
  Rectangle: class { constructor(public x: number, public y: number, public w: number, public h: number) {} },
  Texture: class { source = { update: () => {} }; static from = () => new this({}); constructor({ frame }: { frame?: Frame }) { if (frame) frames.push(frame); } },
}));
/** Takes every call and every value, and draws nothing */
const pen: object = new Proxy(() => pen, { get: () => pen, set: () => true });

it('all graphics fit onto the atlas next to each other', async () => {
  const canvas = { width: 0, height: 0, getContext: () => pen };
  vi.stubGlobal('document', { createElement: () => canvas, documentElement: {}, querySelectorAll: () => [] });
  vi.stubGlobal('location', { search: '?lang=en' });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  const { buildAtlas } = await import('../../src/render/atlas');
  buildAtlas(); // throws when it is full
  expect(frames.length).toBeGreaterThan(100);
  const overlap = (a: Frame, b: Frame) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  expect(frames.filter((f, i) => f.x + f.w > canvas.width || f.y + f.h > canvas.height || frames.some((o, k) => k > i && overlap(f, o)))).toEqual([]);
});
