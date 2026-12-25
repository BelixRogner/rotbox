/** Fullscreen that Escape does not end: the key opens the menu, as in a window. */

interface KeyboardLock { lock?(codes: string[]): Promise<void>; unlock?(): void }

/**
 * Chrome and Edge give the key to a page that has gone fullscreen by itself, not with F11. Holding it always gets out.
 * Other browsers keep it for themselves, and nothing changes there.
 */
export function keepEscape(): void {
  const board = (navigator as { keyboard?: KeyboardLock }).keyboard;
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) board?.lock?.(['Escape']).catch(() => {}); // refused: the browser goes on using it
    else board?.unlock?.();
  });
}
