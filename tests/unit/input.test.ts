import { describe, expect, it, vi } from 'vitest';
import type { Labels } from '../../src/input';

// The texts look for the language of the browser
vi.stubGlobal('location', { search: '' });
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
vi.stubGlobal('document', { documentElement: {}, querySelectorAll: () => [] });
const { Device } = await import('../../src/input');

class Stick extends Device {
  readonly id = 'test';
  readonly kind = 'pad';
  readonly name = 'test';
  readonly labels: Labels = ['', '', '', ''];
  readonly pageLabel = '';
  sign(): string { return ''; }
  y = 0;
  protected read(): void { this.my = this.y; }
}

/** How often "down" counts if the stick is held down during these frames, given in milliseconds */
function downs(frames: readonly number[]): number {
  const d = new Stick();
  let now = 5000, n = 0;
  d.menu(now);
  d.y = 1;
  for (const ms of frames) { now += ms; d.poll(); n += Number(d.menu(now).down); }
  return n;
}

describe('Directions in menus', () => {
  it('count once when pressed and repeat when held', () => {
    expect(downs(Array(20).fill(16))).toBe(1); // 0.3 s
    expect(downs(Array(63).fill(16))).toBe(6); // 1 s
    expect(downs(Array(30).fill(33))).toBe(6);
  });
  it('a slow frame does not turn a short press into a held one', () => {
    expect(downs([16, 900])).toBe(1);
    expect(downs([400, 400, 400, 400, 400])).toBe(1);
  });
});
