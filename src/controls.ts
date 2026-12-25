/** Which key does what. No DOM in here, reading the devices is up to input.ts. */

export const ACTIONS = ['up', 'left', 'down', 'right', 'aimUp', 'aimLeft', 'aimDown', 'aimRight', 'primary', 'secondary', 'ability1', 'ability2', 'reload'] as const;
export type Action = (typeof ACTIONS)[number];
/** The three ways to play with a keyboard, and all controllers together */
export type LayoutId = 'kbm' | 'kb1' | 'kb2' | 'pad';
/** Actions that are missing cannot be changed there, e.g. walking with a stick. The first key is the one on display. */
export type Layout = Readonly<Partial<Record<Action, readonly string[]>>>;
export type Layouts = Record<LayoutId, Layout>;

export const LAYOUT_IDS: readonly LayoutId[] = ['kbm', 'kb1', 'kb2', 'pad'];
/** Mouse buttons are kept with the keys under these names */
export const MOUSE_KEYS = ['MouseLeft', 'MouseMiddle', 'MouseRight'] as const;
export const PAD_KEYS = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'L3', 'R3', 'Back'] as const;
export const ARROWS = { up: 'ArrowUp', left: 'ArrowLeft', down: 'ArrowDown', right: 'ArrowRight' } as const;

const WASD: Layout = { up: ['KeyW'], left: ['KeyA'], down: ['KeyS'], right: ['KeyD'] };
export const DEFAULTS: Layouts = {
  kbm: { ...WASD, primary: ['MouseLeft', 'Space', 'KeyJ'], secondary: ['MouseRight', 'AltLeft', 'KeyV', 'KeyK'], ability1: ['KeyQ', 'KeyL'], ability2: ['KeyE', 'KeyI'], reload: ['KeyR'] },
  kb1: {
    ...WASD, aimUp: [ARROWS.up], aimLeft: [ARROWS.left], aimDown: [ARROWS.down], aimRight: [ARROWS.right],
    primary: ['Space', 'KeyJ'], secondary: ['AltLeft', 'KeyV', 'KeyK'], ability1: ['KeyQ', 'KeyL'], ability2: ['KeyE', 'KeyI'], reload: ['KeyR'],
  },
  kb2: { up: [ARROWS.up], left: [ARROWS.left], down: [ARROWS.down], right: [ARROWS.right], primary: ['Numpad1'], secondary: ['Numpad2'], ability1: ['Numpad3'], ability2: ['Numpad5'], reload: ['Numpad0'] },
  // Shoulder buttons double A, X, B and Y, because the right thumb is on the stick while aiming
  pad: { primary: ['A', 'RT'], secondary: ['X', 'LT'], ability1: ['B', 'LB'], ability2: ['Y', 'RB'], reload: ['R3'] },
};

/** Turns the pages of the shop. Cannot be changed. */
export const PAGE_KEYS: Record<LayoutId, string> = { kbm: 'Tab', kb1: 'Tab', kb2: 'NumpadAdd', pad: 'Back' };

export const actionsOf = (l: Layout): Action[] => ACTIONS.filter((a) => l[a]);
const isMouse = (key: string) => (MOUSE_KEYS as readonly string[]).includes(key);

/** Escape and Enter always open and operate the menus. The others belong to the browser or the system. Left Alt is fine, see input.ts. */
const RESERVED = /^(Escape|Enter|NumpadEnter|F\d+|(Control|Meta|OS)(Left|Right)|AltRight|ContextMenu|PrintScreen|Pause|ScrollLock|NumLock)$/;

export function allowed(id: LayoutId, key: string): boolean {
  if (id === 'pad') return (PAD_KEYS as readonly string[]).includes(key);
  if (isMouse(key)) return id === 'kbm';
  return /^[A-Z][A-Za-z0-9]{2,24}$/.test(key) && !RESERVED.test(key);
}

/** Gives an action a new key. An action that would lose its only key gets the old one in return. */
export function rebind(layout: Layout, action: Action, key: string): Layout {
  const next: Partial<Record<Action, readonly string[]>> = { ...layout, [action]: [key] };
  for (const other of actionsOf(layout)) {
    if (other === action || !layout[other]!.includes(key)) continue;
    const rest = layout[other]!.filter((k) => k !== key);
    next[other] = rest.length ? rest : [layout[action]![0]!];
  }
  return next;
}

/**
 * The keys of an action in menus: the usual ones always work, whatever has been changed, so nobody can lock
 * themselves out. Changed keys work as well, unless they already mean something else there.
 */
export function menuKeys(id: LayoutId, layout: Layout, action: Action): string[] {
  const usual = DEFAULTS[id];
  const taken = (k: string) => k === PAGE_KEYS[id] || actionsOf(usual).some((a) => a !== action && a !== 'reload' && usual[a]!.includes(k)) || (id !== 'kb2' && (Object.values(ARROWS) as string[]).includes(k));
  return [...new Set([...(layout[action] ?? []).filter((k) => !taken(k)), ...(usual[action] ?? [])])].filter((k) => !isMouse(k));
}

/** Reads saved layouts. One that is damaged or does not fit any more falls back to the defaults. */
export function readLayouts(saved: string | null): Layouts {
  let data: unknown;
  try { data = JSON.parse(saved ?? 'null'); } catch { data = null; }
  const all = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const read = (id: LayoutId): Layout => {
    const l = all[id] as Record<string, unknown> | null | undefined, actions = actionsOf(DEFAULTS[id]);
    if (!l || typeof l !== 'object') return DEFAULTS[id];
    const keys = actions.flatMap((a) => (Array.isArray(l[a]) && l[a].length ? (l[a] as unknown[]) : [null]));
    if (!keys.every((k) => typeof k === 'string' && allowed(id, k)) || new Set(keys).size !== keys.length) return DEFAULTS[id];
    // Saved before left Alt was one of the usual keys
    const old = DEFAULTS[id].secondary!.filter((k) => k !== 'AltLeft');
    if (String(l.secondary) === String(old)) l.secondary = DEFAULTS[id].secondary;
    return Object.fromEntries(actions.map((a) => [a, l[a]])) as Layout;
  };
  return { kbm: read('kbm'), kb1: read('kb1'), kb2: read('kb2'), pad: read('pad') };
}
