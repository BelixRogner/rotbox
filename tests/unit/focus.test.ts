import { describe, expect, it, vi } from 'vitest';
import { step, type Direction, type Stop } from '../../src/focus';

vi.stubGlobal('location', { search: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('document', { documentElement: {}, querySelectorAll: () => [] });
const { Draft } = await import('../../src/osk');

const at = (left: number, top: number, width = 40, height = 20, scroller = -1, seen = true): Stop => ({ rect: { left, top, right: left + width, bottom: top + height }, scroller, seen });
const go = (stops: readonly Stop[], from: number, dir: Direction, wrap = false) => step(stops[from]!, stops, dir, wrap);
/** Everything that can be reached from the first one */
function reached(stops: readonly Stop[]): number {
  const seen = new Set([0]);
  for (const i of seen) for (const dir of ['up', 'down', 'left', 'right'] as const) { const n = go(stops, i, dir); if (n >= 0) seen.add(n); }
  return seen.size;
}

describe('Moving by the place on the screen', () => {
  const grid = Array.from({ length: 12 }, (_, i) => at((i % 4) * 44, Math.floor(i / 4) * 24));
  it('goes to the neighbour in a grid and stops at the edge', () => {
    expect(go(grid, 5, 'right')).toBe(6);
    expect(go(grid, 5, 'left')).toBe(4);
    expect(go(grid, 5, 'up')).toBe(1);
    expect(go(grid, 5, 'down')).toBe(9);
    expect([go(grid, 0, 'up'), go(grid, 0, 'left'), go(grid, 11, 'right'), go(grid, 11, 'down')]).toEqual([-1, -1, -1, -1]);
  });
  it('goes on at the other side if it may', () => {
    expect(go(grid, 4, 'left', true)).toBe(7);
    expect(go(grid, 7, 'right', true)).toBe(4);
    expect(go(grid, 1, 'up', true)).toBe(9);
    expect(go(grid, 10, 'down', true)).toBe(2);
  });
  it('goes on at the other side with what the browser measures as well, which cannot be spread', () => {
    class Measured { constructor(private readonly r: Stop['rect']) {} get left() { return this.r.left; } get right() { return this.r.right; } get top() { return this.r.top; } get bottom() { return this.r.bottom; } }
    const real = grid.map((s) => ({ ...s, rect: new Measured(s.rect) }));
    for (const dir of ['up', 'down', 'left', 'right'] as const) expect(real.map((_, i) => go(real, i, dir, true)), dir).toEqual(grid.map((_, i) => go(grid, i, dir, true)));
  });
  it('finds a way between rows with different numbers of buttons', () => {
    const rows = [...Array.from({ length: 10 }, (_, i) => at(i * 22, 0, 20)), at(0, 24, 100), at(104, 24, 114), at(0, 48, 218)];
    expect(go(rows, 2, 'down')).toBe(10);
    expect(go(rows, 8, 'down')).toBe(11);
    expect(go(rows, 12, 'up')).toBe(11); // closest to the middle
    expect(reached(rows)).toBe(rows.length);
  });
  it('stays in a list as long as it goes on there, also out of sight', () => {
    const list = [at(0, 0, 40, 20, 0), at(0, 24, 40, 20, 0), at(0, 48, 40, 20, 0, false), at(0, 50)];
    expect(go(list, 1, 'down')).toBe(2);
    expect(go(list, 2, 'down')).toBe(-1);
    expect(go([...list, at(0, 80)], 2, 'down')).toBe(4);
    // From outside only what can be seen
    expect(go([...list, at(0, 80)], 4, 'up')).toBe(3);
  });
  it('gets from one panel to the other and reaches everything', () => {
    const panel = (x: number, scroller: number) => Array.from({ length: 30 }, (_, i) => at(x + (i % 2) * 50, i * 13, 48, 20, scroller, i < 16));
    const both = [...panel(0, 0), ...panel(900, 1)];
    expect(go(both, 1, 'right')).toBe(30);
    expect(go(both, 30, 'left')).toBe(1);
    expect(reached(both)).toBe(both.length);
  });
});

describe('The keyboard on the screen', () => {
  const LETTERS = ['abcß', 'äöü'];
  it('starts with a capital and goes on with small letters', () => {
    const d = new Draft('', 12);
    expect(d.rows(LETTERS)[0]).toEqual(['A', 'B', 'C', 'ß']);
    expect(d.add('A')).toBe(true);
    expect(d.rows(LETTERS)[1]).toEqual(['ä', 'ö', 'ü']);
    d.erase();
    expect(d.shift).toBe('once');
    expect(new Draft('Max', 12).shift).toBe('off');
  });
  it('capitals: once, locked, off; from the signs it leads back to the letters', () => {
    const d = new Draft('x', 12);
    d.turnShift(); d.turnShift(); d.add('A');
    expect(d.shift).toBe('lock');
    d.turnShift();
    expect(d.shift).toBe('off');
    d.turnPage();
    expect(d.rows(LETTERS)[0]!.join('')).toBe('1234567890');
    d.turnShift();
    expect([d.signs, d.shift]).toEqual([false, 'off']);
  });
  it('is never longer than allowed and deletes whole characters', () => {
    const d = new Draft('', 3);
    expect([...'Jörg'].map((c) => d.add(c))).toEqual([true, true, true, false]);
    expect(d.text).toBe('Jör');
    d.erase(); d.erase();
    expect(d.text).toBe('J');
    d.erase();
    expect(d.erase()).toBe(false);
  });
});
