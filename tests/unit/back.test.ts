import { beforeEach, describe, expect, it, vi } from 'vitest';

/** A browser with a page before the game. gesture() is what the thumb does. */
class Tab {
  entries: { state: unknown; url: string }[] = [{ state: null, url: 'before' }, { state: null, url: '/#OLDC' }];
  at = 1;
  listeners: Record<string, ((e: object) => void)[]> = {};
  watchers: { onclose: (() => void) | null }[] = [];
  get here() { return this.entries[this.at]!; }
  fire(type: string, e: object = {}) { for (const run of this.listeners[type] ?? []) run(e); }
  travel(by: number) {
    if (!this.entries[this.at + by]) return;
    this.at += by;
    if (this.at) this.fire('popstate');
  }
  gesture() { const w = this.watchers.pop(); if (w) w.onclose!(); else this.travel(-1); }
}
let tab: Tab;
const { BackGesture } = await import('../../src/back');
beforeEach(() => {
  tab = new Tab();
  const t = tab;
  vi.stubGlobal('location', { get href() { return t.here.url; } });
  vi.stubGlobal('history', {
    get state() { return t.here.state; },
    replaceState: (state: unknown, _: string, url = t.here.url) => { t.entries[t.at] = { state, url }; },
    pushState: (state: unknown, _: string, url = t.here.url) => { t.entries.splice(++t.at, Infinity, { state, url }); },
    go: (by: number) => t.travel(by), back: () => t.travel(-1),
  });
  vi.stubGlobal('addEventListener', (type: string, run: (e: object) => void) => { (t.listeners[type] ??= []).push(run); });
  vi.stubGlobal('window', { close: () => {}, CloseWatcher: class { onclose = null; constructor() { t.watchers.push(this); } destroy() { t.watchers = t.watchers.filter((w) => w !== this); } } });
});
const start = (watches = false, off = false) => { const back = vi.fn(), stays = vi.fn(); return { back, stays, gesture: new BackGesture({ back, stays }, { watches, off }) }; };

describe('Going back', () => {
  it('lets whoever has touched nothing leave', () => {
    const { back } = start();
    tab.gesture();
    expect([back.mock.calls.length, tab.here.url]).toEqual([0, 'before']);
  });
  it('takes one step every time, and the history does not grow', () => {
    const { back } = start();
    tab.fire('pointerdown');
    for (let i = 1; i < 20; i++) { tab.gesture(); expect(back).toHaveBeenCalledTimes(i); expect(tab.entries).toHaveLength(3); }
  });
  it('leaves after release, and holds on again after guard', () => {
    const { back, gesture } = start();
    tab.fire('pointerdown');
    gesture.release(); gesture.guard();
    tab.gesture();
    expect(back).toHaveBeenCalledTimes(1);
    back.mockImplementation(() => gesture.release());
    tab.gesture();
    tab.fire('pointerdown'); // a touch on the question does not hold anybody
    tab.gesture();
    expect(tab.here.url).toBe('before');
  });
  it('puts one guard back when the step itself holds on', () => {
    const { back, gesture } = start();
    tab.fire('pointerdown');
    back.mockImplementation(() => gesture.guard());
    tab.gesture();
    expect(tab.entries).toHaveLength(3);
  });
  it('keeps the address of the game in every entry, also one that somebody has typed', () => {
    const { back, gesture } = start();
    tab.fire('pointerdown');
    gesture.address('/#CODE');
    tab.gesture();
    expect(tab.entries.map((e) => e.url)).toEqual(['before', '/#CODE', '/#CODE']);
    tab.entries.push({ state: null, url: '/#NEWC' });
    tab.travel(1);
    expect(back).toHaveBeenCalledTimes(1);
    tab.gesture();
    expect(back).toHaveBeenCalledTimes(2);
    expect(tab.here.url).toBe('/#NEWC');
    gesture.release();
    expect([tab.at, tab.here.url]).toEqual([1, '/#NEWC']);
  });
  it('finds its place again after a reload', () => {
    start();
    tab.fire('pointerdown');
    tab.listeners = {};
    const { back } = start();
    tab.fire('pointerdown');
    expect(tab.entries).toHaveLength(3);
    tab.gesture();
    expect(back).toHaveBeenCalledTimes(1);
  });
  it('is caught by a CloseWatcher on phones, which leaves Escape alone', () => {
    const { back, gesture } = start(true);
    tab.gesture(); tab.gesture();
    expect(back).toHaveBeenCalledTimes(2);
    tab.fire('keydown', { key: 'Escape' });
    tab.watchers.pop()!.onclose!();
    expect(back).toHaveBeenCalledTimes(2);
    expect(tab.watchers).toHaveLength(1);
    gesture.release();
    expect(tab.watchers).toHaveLength(0);
  });
  it('changes nothing where there is no such gesture', () => {
    const { gesture } = start(true, true);
    tab.fire('pointerdown');
    gesture.release(); gesture.guard();
    expect([tab.entries.length, tab.watchers.length]).toEqual([2, 0]);
  });
});
