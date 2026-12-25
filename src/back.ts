/**
 * The back gesture of phones and the back button of browsers, as a step back inside of the game.
 *
 * Above the first entry of the history lies a guard. Going back leaves the guard, the game takes its step and puts it
 * there again. Without a guard the next step back really leaves the page, that is what release() is for.
 *
 * Chrome skips entries that were added while nobody had touched the page since the last step back. The next touch makes
 * up for it, so only a gesture before that would get past the guard. On phones a CloseWatcher catches it: one of them
 * is always allowed, and after it has closed a new one is. Computers get none, there it would also react to Escape.
 */

interface Host {
  /** Somebody goes back. May call release(). */
  back: () => void;
  /** Without a guard somebody went forward or came back to the page, so they are here to stay */
  stays: () => void;
}
interface Watcher { onclose: (() => void) | null; destroy(): void }
type State = { step?: number } | null;

/** So long after Escape a CloseWatcher only repeats what the key has already done, in milliseconds */
const ECHO = 200;

export class BackGesture {
  /** Number of the entry we are at, 0: the first one of the game */
  private at = 0;
  /** The address of the game, for every entry. Otherwise a step back would bring back an old code. */
  private url = location.href;
  private guarded = true;
  /** On the way down to the first entry, that is no step of anybody */
  private silent = false;
  private watcher: Watcher | null = null;
  private escaped = -Infinity;

  /** watches: this is a phone. off: there is no such gesture, as in installed apps on iPhones */
  constructor(private readonly host: Host, private readonly options: { watches: boolean; off: boolean }) {
    if (options.off) return;
    const step = this.step();
    // After a reload the entries are still there
    if (step === undefined) history.replaceState({ step: 0 }, ''); else this.at = step;
    addEventListener('popstate', () => this.moved());
    addEventListener('pageshow', (e) => { if (e.persisted && !this.guarded) host.stays(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.escaped = performance.now(); }, true);
    // Whoever has not touched anything yet leaves without being held up
    for (const type of ['pointerdown', 'pointerup', 'keydown'] as const) addEventListener(type, () => this.arm(), { capture: true, passive: true });
    this.watch();
  }

  private step(): number | undefined { return (history.state as State)?.step; }

  private moved(): void {
    const from = this.at, to = this.step();
    if (to === undefined) { this.adopt(); return; }
    this.at = to;
    if (location.href !== this.url) history.replaceState({ step: to }, '', this.url);
    if (this.silent) { this.silent = false; if (this.guarded) this.arm(); return; }
    if (to > from) { if (!this.guarded) this.host.stays(); return; }
    if (to === from) return;
    this.host.back();
    if (this.guarded && this.at === to) this.push();
  }
  /** Somebody has typed another code into the address: that entry is a guard like the others */
  private adopt(): void {
    this.at++;
    this.url = location.href;
    history.replaceState({ step: this.at }, '');
  }
  private push(): void {
    this.at++;
    history.pushState({ step: this.at }, '', this.url);
  }
  private arm(): void {
    if (this.options.off || !this.guarded || this.silent) return;
    if (this.at === 0) this.push();
    this.watch();
  }
  private watch(): void {
    const { CloseWatcher } = window as { CloseWatcher?: new () => Watcher };
    if (!this.options.watches || !CloseWatcher || this.watcher || !this.guarded) return;
    const watcher = this.watcher = new CloseWatcher();
    watcher.onclose = () => {
      if (this.watcher !== watcher) return;
      this.watcher = null;
      if (performance.now() - this.escaped > ECHO) this.host.back();
      this.watch();
    };
  }

  /** From now on the next step back leaves the page */
  release(): void {
    if (this.options.off || !this.guarded) return;
    this.guarded = false;
    this.watcher?.destroy();
    this.watcher = null;
    if (this.at === 0) return;
    this.silent = true;
    history.go(-this.at);
  }
  /** The game holds on to the gesture again */
  guard(): void {
    this.guarded = true;
    this.arm();
  }
  /** Ends the app, or goes to the page before this one. Often neither is allowed, then nothing happens. After release(). */
  leave(): void {
    window.close();
    history.back();
  }
  /** Another address without a new entry, for the code of an online game */
  address(url: string): void {
    history.replaceState(history.state, '', url);
    this.url = location.href;
  }
}
