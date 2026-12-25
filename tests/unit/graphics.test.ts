import { expect, it } from 'vitest';
import { DEFAULT_GRAPHICS, FPS_LIMITS, FrameLimiter, HANDHELD_GRAPHICS, next, readGraphics } from '../../src/graphics';

const drawn = (hz: number, limit: number) => {
  const l = new FrameLimiter();
  let n = 0;
  for (let i = 0; i < hz * 10; i++) if (l.ready(1e5 + (i * 1000) / hz + ((i * 7) % 5) * 0.1, limit)) n++;
  return n / 10;
};

it('draws no more than the limit and no less than possible', () => {
  for (const limit of [60, 40, 30]) expect(Math.abs(drawn(120, limit) - limit), String(limit)).toBeLessThan(1);
  expect(Math.abs(drawn(144, 60) - 60)).toBeLessThan(1);
  for (const limit of FPS_LIMITS.slice(0, 3)) expect(Math.abs(drawn(60, limit) - 60), String(limit)).toBeLessThan(1);
});

it('does not catch up after a pause', () => {
  const l = new FrameLimiter();
  l.ready(0, 30);
  expect([l.ready(5000, 30), l.ready(5008, 30), l.ready(5033.4, 30)]).toEqual([true, false, true]);
});

it('ignores a broken storage and steps through the options in both directions', () => {
  for (const s of [null, 'nonsense', '{"fps":7,"resolution":"x"}', '[]']) expect(readGraphics(s)).toEqual(DEFAULT_GRAPHICS);
  expect(readGraphics('{"fps":60,"resolution":50,"effects":"low"}')).toEqual({ fps: 60, resolution: 50, effects: 'low' });
  expect([next(FPS_LIMITS, 0, -1), next(FPS_LIMITS, 30, 1)]).toEqual([30, 0]);
});

it('phones start with fewer pixels, until somebody chooses', () => {
  expect(readGraphics(null, HANDHELD_GRAPHICS).resolution).toBe(75);
  expect(readGraphics('{"resolution":100}', HANDHELD_GRAPHICS).resolution).toBe(100);
  expect(readGraphics(null).resolution).toBe(100);
});
