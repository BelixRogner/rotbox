import './style.css';
import 'pixi.js/unsafe-eval'; // allows a strict Content-Security-Policy without eval
import { Sound } from './audio';
import { Catalogue } from './catalogue';
import { DEFAULTS, LAYOUT_IDS, actionsOf, readLayouts, rebind, type Action, type LayoutId } from './controls';
import { applyStatic, nextLang, t } from './i18n';
import { EFFECTS, FPS_LIMITS, FrameLimiter, RESOLUTIONS, next, readGraphics, type GraphicsSettings } from './graphics';
import { describe, starter, type Owner } from './info';
import { InfoBox } from './infobox';
import { Inputs, Pad, type Device, type MenuInput } from './input';
import { LabPanel } from './labpanel';
import { icon, loadIcons } from './icons';
import { choice as chooser, named, names, roundName, roundWinner } from './markup';
import { BROWSE_KEYS, SHOWCASE_KEY, Showcase } from './showcase/showcase';
import { NetGame, webSocketConnect } from './net/client';
import { CODE_ALPHABET, CODE_LENGTH, MAX_PLAYERS, cleanName, isOpen, normalizeCode, readSettings, type BotChoice, type MatchSettings, type Profile } from './net/protocol';
import { Renderer } from './render/renderer';
import { Bots, botInput, botShop } from './sim/bot';
import { ringCloses } from './sim/arena';
import { ARENA, BOT_SKILLS, CHARACTERS, toCharacter, type CharacterId } from './sim/content';
import { openLab } from './sim/lab';
import { loadSim, saveSim } from './sim/save';
import { MODES, Sim, TICK, type GameEvent, type GameSetup, type PlayerInput } from './sim/sim';
import type { ShopActions } from './shop';
import { Ui, type LocalPlayer, type Screen, type Team } from './ui';

declare const __BUILD__: string;

const query = new URLSearchParams(location.search);
const stress = Math.min(2500, Number(query.get('stress')) || 0);
const autoplay = query.has('bot');
/** ?lab=knight opens the lab with this character right away */
const tryOut = query.get('lab');
/** Test runs are experiments on the side: they neither save nor touch the saved run */
const throwaway = ['stress', 'bot', 'seed'].some((k) => query.has(k)) || !!tryOut;
/** Milliseconds between two saves of a local run */
const SAVE_EVERY = 2000;
/** Computer players buy this many milliseconds after the shop has opened */
const BOT_SHOP_MS = 1500;
const NEUTRAL: PlayerInput = { mx: 0, my: 0, buttons: 0 };
/** The menu of a running game and what lies below it. The settings can also be opened from the title screen. */
const PAUSED: ReadonlySet<Screen> = new Set<Screen>(['pause', 'settings', 'graphics', 'controls']);
const CHARACTER_IDS = Object.keys(CHARACTERS) as CharacterId[];
const store = {
  get: (k: string) => localStorage.getItem(`rotbox.${k}`),
  set: (k: string, v: string) => localStorage.setItem(`rotbox.${k}`, v),
  remove: (k: string) => localStorage.removeItem(`rotbox.${k}`),
};

async function boot(): Promise<void> {
  applyStatic();
  const layouts = readLayouts(store.get('keys'));
  const ui = new Ui(), sound = new Sound(), inputs = new Inputs(layouts);
  const pictures = loadIcons(); // while the graphics are being drawn
  const renderer = await Renderer.create(document.getElementById('stage')!, query.get('renderer') === 'webgpu' ? 'webgpu' : 'webgl');
  renderer.shakeOn = store.get('shake') !== '0';
  let graphics = readGraphics(store.get('graphics'));
  renderer.setGraphics(graphics);
  ui.sound = (k) => sound.ui(k);
  const catalogue = new Catalogue(document.getElementById('catalogue')!, closeCatalogue);
  catalogue.sound = ui.sound;
  const labPanel = new LabPanel(document.getElementById('lab')!, () => sound.ui('ok'));
  const showcase = new Showcase(renderer, () => sound.ui('ok'), (message) => ui.toast(message));

  let mode: Screen = 'title';
  /** Devices taking part at this screen, in player order */
  let joined: Device[] = [];
  /** The simulation on screen: the demo behind the menus, a local game or the replica of an online game */
  let sim: Sim;
  let demo = true;
  let net: NetGame | null = null;
  /** Devices that asked for a seat in the online lobby and wait for the answer */
  let waiting: Device[] = [];
  let acc = 0, last = performance.now(), savedAt = last;
  /** Seed of the arena on screen, the renderer paints the ground from it */
  let seed = 0;
  let best = Number(store.get('best')) || 0, record = false, overAt = 0, shopWave = 0;
  let settings = storedSettings();
  /** Who has moved the cursor of the menu last. On the card of a bot it listens only to them, the others keep their own cards. */
  let cursorOf: Device | null = null;
  /** Rounds of the arena: the last one that had its countdown and the last one with a word about the ring, and the seconds until the current one begins. Online the server counts. */
  let counted = 0, warned = 0, startsIn = 0;
  /** Plays the computer players of a local game */
  let bots = new Bots(0);
  let shopSince = 0;
  let invited = normalizeCode(location.hash.slice(1));
  let letters = '', cursor = 0;
  let debug = stress > 0, simMs = 0, drawMs = 0, fps = 60;
  let showFps = store.get('fps') === '1', frames = 0, framesSince = last;
  const limiter = new FrameLimiter();
  /** Keys on display in the settings, and the action that waits for a new one */
  let editing: LayoutId = 'keyboard', asking: Action | null = null;
  /** Whose menu is open: the seat at this screen, and the device that opened it. null: opened by nobody on purpose, the first one to press something gets it. */
  let menuOf: { seat: number; by: Device } | null = null;
  /** The name that travels along while a player tries out devices, and what the current one was called before */
  let lent: { seat: number; name: string; device: Device; before: string } | null = null;
  const debugEl = document.getElementById('debug')!, codeInput = document.getElementById('codeInput') as HTMLInputElement;

  const setMode = (m: Screen) => {
    inputs.cancel();
    // A name being typed is kept, and the keys go back to the game
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (!PAUSED.has(m)) { menuOf = null; lent = null; }
    mode = m;
    ui.show(m);
  };
  const playing = () => !demo;
  /** The game stands still. Online the server decides that. */
  const held = () => playing() && (net ? !!net.pause : PAUSED.has(mode) || startsIn > 0);
  /** Lab runs are for trying things out: they never count as a record and are nothing to keep. */
  const isLabRun = () => sim.lab !== null;
  const locals = (): LocalPlayer[] => (net ? joined.slice(0, net.own.length).map((device, i) => ({ pid: net!.own[i]!, device })) : joined.map((device, pid) => ({ pid, device })));

  // ── Names ────────────────────────────────────────────────────────

  // Remembered per device
  const nameKey = (d: Device) => `name.${d.id}`;
  const deviceName = (d: Device) => cleanName(store.get(nameKey(d)));
  const profile = (d: Device): Profile => ({ name: deviceName(d), device: d.kind });
  const rename = (d: Device, name: string) => store.set(nameKey(d), cleanName(name));
  /** Tells the others about a new name or device */
  function sendProfile(d: Device): void {
    const own = locals().find((l) => l.device === d);
    if (net && own) net.send({ t: 'profile', pid: own.pid, profile: profile(d) });
  }
  ui.deviceName = deviceName;
  names.of = (pid) => (net ? net.profiles[pid]?.name ?? '' : joined[pid] ? deviceName(joined[pid]) : '');

  // ── Characters ───────────────────────────────────────────────────

  /** Remembered per seat at this screen */
  const choice = (i: number) => toCharacter(store.get(`char${i}`));
  const choices = () => joined.map((_, i) => choice(i));
  /** Left and right on the title screen or in the lobby. i counts the players at this screen. */
  function changeCharacter(i: number, step: number): void {
    const pid = mode === 'lobby' ? net?.own[i] : undefined;
    const from = pid === undefined ? choice(i) : toCharacter(net!.chars[pid]);
    const next = CHARACTER_IDS[(CHARACTER_IDS.indexOf(from) + step + CHARACTER_IDS.length) % CHARACTER_IDS.length]!;
    store.set(`char${i}`, next);
    if (pid !== undefined) net!.choose(pid, next);
    sound.ui('move');
  }

  /** Whose values and keys the info box shows. Before a game: what the chosen character starts with. */
  function owner(pid: number): Owner | null {
    const labels = locals().find((l) => l.pid === pid)?.device.labels;
    if (!playing()) return { gear: starter(team()[openSeats().indexOf(pid)]?.char ?? (net ? toCharacter(net.chars[pid]) : choice(pid))), labels, wave: 0 };
    const gear = sim.players[pid];
    return gear ? { gear, labels, wave: sim.wave, arena: !!sim.arena } : null;
  }
  new InfoBox((ref) => describe(ref, owner));

  // ── Starting and leaving games ───────────────────────────────────

  function newSim(players: number, prepare?: (s: Sim) => void, setup?: Partial<GameSetup>): void {
    const s = Number(query.get('seed')) || (Math.random() * 2 ** 31) | 0, next = new Sim(s, players, setup);
    prepare?.(next);
    showSim(next, s);
  }
  function showSim(next: Sim, nextSeed: number): void {
    sim = next;
    seed = nextSeed;
    bots = new Bots(seed);
    // With computer players on the team the camera stays with the people
    renderer.focus = sim.players.some((p) => p.cpu) ? new Set(sim.players.filter((p) => !p.cpu).map((p) => p.id)) : null;
    renderer.reset(sim, seed);
    inputs.keyboard.aimByKeys();
    acc = 0;
    counted = warned = startsIn = 0;
  }
  function startDemo(): void {
    demo = true;
    newSim(2);
    sim.god = true;
    for (let i = 0; i < 3; i++) sim.startWave(); // some life in the background
  }
  function title(): void {
    net?.leave();
    net = null;
    waiting = [];
    settings = storedSettings(); // those of an online game may have been somebody else's
    ui.status(null);
    startDemo();
    setMode('title');
    if (invited) ui.menuIndex = 2;
  }
  /** How many would take part. The arena needs two. */
  const fighters = () => (net ? net.seats.filter((s) => s !== 'empty').length : Math.max(1, joined.length) + team().length);
  const lonely = () => (net?.settings ?? settings).mode === 'arena' && fighters() < 2;
  /** Instead of an empty match: says what is missing and offers a bot */
  function needSomebody(): void {
    sound.ui('no');
    ui.toast(t.arena.needTwo, true);
    if (mode === 'over' || !botEntries().length) return;
    cursorOf = joined[0] ?? null;
    ui.menuIndex = entries().length - 1;
  }
  /** Online again with the same people, or from the lobby */
  function startOnline(): void {
    if (lonely()) needSomebody(); else net?.send({ t: 'start' });
  }
  function startLocal(): void {
    // The stress test and the autoplayer start right away and without extras
    const plain = stress > 0 || autoplay;
    if (!plain && lonely()) { needSomebody(); return; }
    demo = false;
    const mates = plain ? [] : team();
    const enlist = (s: Sim) => mates.forEach((b, i) => { s.players[joined.length + i]!.cpu = b.skill; });
    newSim(joined.length + mates.length, enlist, { characters: [...choices(), ...mates.map((b) => b.char)], friendlyFire: !plain && settings.friendlyFire, ...(plain ? {} : { mode: settings.mode, rounds: settings.rounds }) });
    if (stress) {
      sim.god = true;
      sim.toSpawn = 0;
      while (sim.zn < stress) {
        const x = 40 + Math.random() * 2320, y = 40 + Math.random() * 1520;
        if (!sim.map.isSolid(x, y)) sim.spawnZombie([0, 0, 0, 1, 2, 3, 4][(Math.random() * 7) | 0]!, x, y, 0);
      }
    }
    sound.ui('start');
    shopWave = 0;
    setMode('game');
    saveRun();
  }
  function startLab(characters = choices()): void {
    demo = false;
    newSim(joined.length, openLab, { characters });
    sound.ui('start');
    setMode('game');
  }
  function goOnline(code: string | null): void {
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    waiting = [];
    let hosting = false;
    const game: NetGame = new NetGame(webSocketConnect(url, Number(query.get('lag')) || 0), __BUILD__, {
      seats: () => {
        while (waiting.length && joined.length < game.own.length) joined.push(waiting.shift()!);
        if (!game.seats.some(isOpen)) waiting = [];
        if (game.host && !hosting) {
          hosting = true;
          // Whoever creates a game brings their settings along, whoever takes over later goes on with those of the game
          if (code) settings = game.settings; else game.send({ t: 'settings', settings });
        }
        renderer.focus = game.sim && !demo ? new Set(game.own) : null;
        ui.refresh();
        history.replaceState(null, '', `${location.pathname}${location.search}#${game.code}`);
        if (mode === 'connecting') setMode('lobby');
      },
      run: (s, seed) => {
        forgetRun();
        demo = false;
        sim = s;
        warned = 0;
        renderer.reset(s, seed);
        inputs.keyboard.aimByKeys();
        renderer.focus = new Set(game.own);
        shopWave = 0;
        sound.ui('start');
        if (!PAUSED.has(mode)) setMode('game');
      },
      notice: (kind, pid) => ui.toast((kind === 'dropped' && game.sim?.arena ? t.arena : t.online)[kind as 'dropped'](names.of(pid) || t.hud.player(pid + 1))),
      status: (s) => ui.status(s === 'reconnecting' ? t.online.reconnecting : null),
      end: (error) => {
        ui.toast(t.online.errors[error], true);
        sound.ui('no');
        net = null;
        if (error === 'notFound' || error === 'lost' || error === 'closed') { invited = ''; history.replaceState(null, '', location.pathname + location.search); }
        title();
      },
    });
    net = game;
    setMode('connecting');
    const profiles = joined.map(profile);
    if (code) game.join(code, joined.length, choices(), profiles); else game.create(joined.length, choices(), profiles);
  }
  // ── The saved run ────────────────────────────────────────────────

  /** Keeps a local run in the browser, so that it survives a reload */
  function saveRun(): void {
    if (throwaway || demo || net || isLabRun()) return;
    if (sim.phase === 'over') { forgetRun(); return; }
    try {
      store.set('run', JSON.stringify({ seed, devices: joined.map((d) => d.id), sim: saveSim(sim) }));
    } catch {
      forgetRun(); // storage is full: rather no save than an outdated one
    }
  }
  function forgetRun(): void {
    if (!throwaway) store.remove('run');
  }
  /** Brings the saved run back, paused. False if there is none that can be used. */
  function restoreRun(): boolean {
    try {
      const run = JSON.parse(store.get('run') ?? 'null');
      const saved = loadSim(run?.sim);
      if (!saved || saved.phase === 'over' || typeof run.seed !== 'number') return false;
      const devices = (run.devices as string[]).map((id) => inputs.device(id)).filter((d) => d !== null);
      // People come first, then the computer players
      const people = saved.players.filter((p) => !p.cpu).length;
      if (devices.length !== people || saved.players.slice(0, people).some((p) => p.cpu) || new Set(devices).size !== devices.length) return false;
      demo = false;
      joined = devices;
      shopWave = 0; // resuming in the shop has to build it again
      showSim(saved, run.seed);
      openMenu(null);
      return true;
    } catch {
      return false;
    }
  }
  function quitRun(): void {
    forgetRun();
    title();
  }
  /** After a reload a controller may come back under another number: it takes over the seat of the missing one. */
  function reclaimPads(): void {
    joined.forEach((d, i) => {
      if (!(d instanceof Pad) || d.connected) return;
      const free = inputs.devices.find((x) => x instanceof Pad && x.connected && !joined.includes(x));
      if (free) joined[i] = free;
    });
  }

  // ── Whose menu it is ─────────────────────────────────────────────

  const isPad = (d: Device) => d instanceof Pad;
  /**
   * The seat a device may open the menu for, or take a menu that nobody owns. -1: none. Whoever plays has their own.
   * The seat of a missing controller is looked after by the keyboard and by free controllers. For somebody who plays
   * alone the keyboard always works.
   */
  function seatFor(d: Device): number {
    const seats = locals().map((l) => l.device), own = seats.indexOf(d);
    if (own >= 0 || !d.connected) return own;
    const missing = seats.findIndex((x) => !x.connected);
    return missing < 0 && !isPad(d) && seats.length === 1 ? 0 : missing;
  }
  /** Devices that control the open menu: whoever has the seat, whoever opened it (they may have switched since), and who else acts for the seat */
  function hands(): Device[] {
    if (!menuOf) return [];
    const { seat, by } = menuOf;
    return inputs.devices.filter((d) => d.connected && (d === by || seatFor(d) === seat));
  }
  /** The seat the menu is about: that of the owner, or the only one. -1 while nobody knows. */
  const menuSeat = () => menuOf?.seat ?? (locals().length === 1 ? 0 : -1);
  /** The entry for the device comes and goes with the owner, the cursor stays where it is */
  function setOwner(next: typeof menuOf): void {
    const before = entries().length;
    menuOf = next;
    if (mode === 'pause') ui.menuIndex = Math.max(0, ui.menuIndex + entries().length - before);
  }
  const claim = (d: Device) => setOwner({ seat: seatFor(d), by: d });
  /** The mouse belongs to whoever plays with the keyboard. If nobody does, everybody may click. */
  const mouseSeat = () => locals().findIndex((l) => !isPad(l.device));
  const mayClick = () => demo || !menuOf || mouseSeat() < 0 || mouseSeat() === menuOf.seat;
  /** Whose presses answer the question for a new key. Whoever holds no such device needs somebody else's. */
  function mayAnswer(d: Device): boolean {
    const own = hands();
    if (demo || !menuOf || own.includes(d) || (!isPad(d) && mayClick())) return true;
    return isPad(d) === (editing === 'pad') && !own.some((x) => isPad(x) === isPad(d));
  }
  /** Settings opened from the title are for everybody, also for those who have not joined yet */
  const operators = () => inputs.devices.filter((d) => d.connected);

  function enterCode(): void {
    letters = '';
    cursor = 0;
    codeInput.value = '';
    setMode('code');
    codeInput.focus();
  }
  function submitCode(): void {
    if (letters.length < CODE_LENGTH) { sound.ui('no'); return; }
    codeInput.blur();
    goOnline(letters);
  }

  const act: ShopActions = {
    buy: (pid, index, slot) => (net ? net.send({ t: 'buy', pid, index, slot }) : void sim.buy(pid, index, slot)),
    reroll: (pid) => (net ? net.send({ t: 'reroll', pid }) : void sim.reroll(pid)),
    ready: (pid, on) => (net ? net.send({ t: 'ready', pid, on }) : sim.setReady(pid, on)),
  };

  // ── Menus ────────────────────────────────────────────────────────

  /** change: what left and right do, drop: what the button for back does instead of leaving */
  type Entry = [label: string, run: () => void, change?: (step: number) => void, drop?: () => void];
  const onOff = (b: boolean) => (b ? t.menu.on : t.menu.off);
  function storedSettings(): MatchSettings {
    try {
      return readSettings(JSON.parse(store.get('setup') ?? 'null'));
    } catch {
      return readSettings(null);
    }
  }
  function changeSettings(next: MatchSettings): void {
    settings = next;
    store.set('setup', JSON.stringify(next));
    net?.send({ t: 'settings', settings });
  }
  /** Not with left and right: those change the own character here */
  const chooseMode = (): Entry => [
    `<span class="modes">${MODES.map((m) => `<i class="${m === settings.mode ? 'on' : ''}">${icon('ui', m === 'arena' ? 'swords' : 'dead')}${t.arena.modes[m]}</i>`).join('')}</span>`,
    () => changeSettings({ ...settings, mode: next(MODES, settings.mode, 1) }),
  ];
  /** What else there is to choose depends on the mode: in the arena everybody is an enemy anyway */
  const modeOption = (): Entry => (settings.mode === 'arena' ? [t.arena.rounds(settings.rounds), () => changeSettings({ ...settings, rounds: next(ARENA.rounds, settings.rounds, 1) })] : friendlyFire());
  const friendlyFire = (): Entry => [`${t.setup.friendlyFire}: ${onOff(settings.friendlyFire)}`, () => changeSettings({ ...settings, friendlyFire: !settings.friendlyFire })];

  // ── Bots on the overview of the players ──────────────────────────

  const mayChangeBots = () => !net || net.host;
  /** Seats that people leave to bots. At this screen the first one always waits for a person. */
  const openSeats = () => (net ? net.seats.flatMap((s, i) => (isOpen(s) ? [i] : [])) : [0, 1, 2, 3].slice(Math.max(1, joined.length)));
  /** The bots that have a seat */
  const team = () => (mayChangeBots() ? settings : net!.settings).bots.slice(0, openSeats().length);
  const setTeam = (next: BotChoice[]) => changeSettings({ ...settings, bots: next });
  const removeBot = (n: number) => setTeam(team().filter((_, i) => i !== n));
  const changeBot = (n: number, change: Partial<BotChoice>) => setTeam(team().map((b, i) => (i === n ? { ...b, ...change } : b)));
  const stepBot = (n: number, step: number) => changeBot(n, { char: next(CHARACTER_IDS, team()[n]!.char, step) });
  /** With a character nobody has yet, as good as the bot before */
  function addBot(): void {
    const bots = team(), people = net ? net.chars.filter((_, i) => !isOpen(net!.seats[i]!)) : [choice(0), ...choices()];
    if (bots.length >= openSeats().length) return;
    const taken = [...people, ...bots.map((b) => b.char)];
    setTeam([...bots, { char: CHARACTER_IDS.find((c) => !taken.includes(c))!, skill: bots.at(-1)?.skill ?? 'normal' }]);
  }
  /** Come after the menu, but are above it on the screen: up from the first entry leads to them */
  function botEntries(): Entry[] {
    if (!mayChangeBots()) return [];
    const bots = team(), skills = Object.keys(BOT_SKILLS) as BotChoice['skill'][];
    const cards = bots.map((b, n): Entry => ['', () => changeBot(n, { skill: next(skills, b.skill, 1) }), (step) => stepBot(n, step), () => removeBot(n)]);
    return bots.length < openSeats().length ? [...cards, ['', addBot]] : cards;
  }
  /** Where the cursor is among them, below 0: in the menu */
  const cursorAtBot = () => ui.menuIndex - (entries().length - botEntries().length);
  const onCard = () => (mode === 'title' || mode === 'lobby') && cursorAtBot() >= 0;
  const busyWithBot = (d: Device) => d === cursorOf && onCard();
  /** Bots go when people come, and people take their cursor along */
  function keepCursor(): void {
    if (!onCard()) return;
    const last = entries().length - 1;
    if (!botEntries().length || !cursorOf || !joined.includes(cursorOf)) ui.menuIndex = 0;
    ui.menuIndex = Math.min(ui.menuIndex, last);
  }
  function toggleFps(): void {
    showFps = !showFps;
    debugEl.textContent = '';
    store.set('fps', showFps ? '1' : '0');
  }
  const language: Entry = ['', () => { nextLang(); ui.refresh(); }];
  const openSettings: Entry = ['', () => setMode('settings')], openKeys: Entry = ['', openControls], resume: Entry = ['', () => setMode('game')];
  const openCatalogue: Entry = ['', () => { setMode('catalogue'); catalogue.open(); }];

  /** Everything this player could switch to: what is there and not in use by somebody else */
  const choosable = (d: Device) => inputs.devices.filter((x) => x === d || (x.connected && !joined.includes(x)));
  /** Another device takes over the seat, also in the middle of a game */
  function changeDevice(i: number, step: number): void {
    const old = joined[i]!, all = choosable(old), next = all[(all.indexOf(old) + step + all.length) % all.length]!;
    // The name goes along. Devices that were only passed on the way get back the one they had.
    const name = lent?.seat === i ? lent.name : deviceName(old);
    if (name && lent?.seat === i) rename(lent.device, lent.before);
    lent = { seat: i, name, device: next, before: deviceName(next) };
    if (name) rename(next, name);
    joined[i] = next;
    sendProfile(next);
    next.rumble(0.4, 90);
    saveRun();
  }
  function deviceEntry(i: number, label: string): Entry {
    const d = joined[i]!;
    return [`${label}: ${choosable(d).length > 1 ? chooser(d.name) : d.name}`, () => changeDevice(i, 1), (step) => changeDevice(i, step)];
  }
  function closeSettings(): void {
    setMode(demo ? 'title' : 'pause');
    ui.menuIndex = entries().indexOf(openSettings);
  }
  function closeCatalogue(): void {
    setMode('title');
    ui.menuIndex = entries().indexOf(openCatalogue);
  }
  const openGraphics: Entry = ['', () => setMode('graphics')];
  function closeGraphics(): void {
    setMode('settings');
    ui.menuIndex = entries().indexOf(openGraphics);
  }
  function changeGraphics(change: Partial<GraphicsSettings>): void {
    graphics = { ...graphics, ...change };
    store.set('graphics', JSON.stringify(graphics));
    renderer.setGraphics(graphics);
  }
  function openControls(): void {
    const d = joined[Math.max(0, menuSeat())];
    if (d) editing = d.kind;
    setMode('controls');
  }
  function closeControls(): void {
    setMode('settings');
    ui.menuIndex = entries().indexOf(openKeys);
  }
  function keepLayout(next: typeof layouts[LayoutId]): void {
    layouts[editing] = next;
    store.set('keys', JSON.stringify(layouts));
  }
  function askKey(action: Action): void {
    const id = editing;
    inputs.ask({
      id,
      from: mayAnswer,
      refuse: () => { sound.ui('no'); ui.toast(t.settings.refused); },
      answer: (key) => {
        asking = null;
        if (key === null) return;
        keepLayout(rebind(layouts[id], action, key));
        sound.ui('ok');
      },
    });
    asking = action;
  }
  /** What Escape or the back button does */
  const exits: Partial<Record<Screen, () => void>> = { pause: () => setMode('game'), settings: closeSettings, graphics: closeGraphics, controls: closeControls };

  function entries(): Entry[] {
    language[0] = `${t.title.language}: ${t.languageName}`;
    openSettings[0] = t.settings.title;
    openCatalogue[0] = t.catalogue.title;
    openKeys[0] = t.settings.keys;
    resume[0] = t.menu.resume;
    openGraphics[0] = t.graphics.title;
    switch (mode) {
      case 'title': return [
        [t.title.playLocal, withPlayer(startLocal)],
        [named(icon('ui', 'online'), t.title.createOnline), withPlayer(() => goOnline(null))],
        [named(icon('ui', 'online'), invited.length === CODE_LENGTH ? `${t.title.joinOnline} ${invited}` : t.title.joinOnline), withPlayer(() => (invited.length === CODE_LENGTH ? goOnline(invited) : enterCode()))],
        chooseMode(),
        modeOption(),
        language,
        [t.title.lab, withPlayer(() => startLab())],
        openCatalogue,
        openSettings,
        ...botEntries(),
      ];
      case 'lobby': return [
        [t.online.start, startOnline],
        ...(net?.host ? [chooseMode(), modeOption()] : []),
        [t.online.copy, copyLink],
        [t.online.leave, leaveOnline],
        ...botEntries(),
      ];
      case 'pause': return [
        ...(menuSeat() < 0 ? [] : [deviceEntry(menuSeat(), t.menu.device)]),
        resume,
        openSettings,
        net ? [t.online.leave, leaveOnline] : [t.menu.toTitle, quitRun],
      ];
      case 'settings': return [
        // During a game everybody finds their own at the top of the menu
        ...(demo ? locals().map(({ pid }, i) => deviceEntry(i, t.settings.plays(ui.name(pid)))) : []),
        openKeys,
        openGraphics,
        [`${t.menu.sound}: ${onOff(!sound.muted)}`, () => sound.toggle()],
        language,
        [t.settings.back, closeSettings],
      ];
      case 'graphics': {
        const option = (label: string, change: (step: number) => void): Entry => [label, () => change(1), change];
        return [
          option(`${t.graphics.limit}: ${chooser(graphics.fps ? `${graphics.fps} FPS` : t.graphics.display)}`, (step) => changeGraphics({ fps: next(FPS_LIMITS, graphics.fps, step) })),
          option(`${t.graphics.resolution}: ${chooser(`${graphics.resolution} % (${renderer.pixels})`)}`, (step) => changeGraphics({ resolution: next(RESOLUTIONS, graphics.resolution, step) })),
          option(`${t.graphics.effects}: ${chooser(t.graphics.levels[graphics.effects])}`, (step) => changeGraphics({ effects: next(EFFECTS, graphics.effects, step) })),
          [`${t.menu.shake}: ${onOff(renderer.shakeOn)}`, () => { renderer.shakeOn = !renderer.shakeOn; store.set('shake', renderer.shakeOn ? '1' : '0'); }],
          [`${t.menu.fps}: ${onOff(showFps)}`, toggleFps],
          [t.menu.fullscreen, fullscreen],
          [t.settings.back, closeGraphics],
        ];
      }
      case 'controls': {
        const change = (step: number) => { editing = LAYOUT_IDS[(LAYOUT_IDS.indexOf(editing) + step + LAYOUT_IDS.length) % LAYOUT_IDS.length]!; };
        return [
          [`${t.settings.keysFor}: ${chooser(t.devices[editing])}`, () => change(1), change],
          ...actionsOf(DEFAULTS[editing]).map((a): Entry => ['', () => askKey(a)]),
          [t.settings.reset, () => keepLayout(DEFAULTS[editing])],
          [t.settings.back, closeControls],
        ];
      }
      case 'over': return [
        [sim.arena ? t.arena.rematch : t.menu.again, () => (net ? startOnline() : startLocal())],
        net ? [t.online.leave, leaveOnline] : [t.menu.toTitle, quitRun],
      ];
      default: return [];
    }
  }
  /** Clicking without having joined means: play with the keyboard */
  const withPlayer = (run: () => void) => () => { if (!joined.length) joined = [inputs.keyboard]; run(); };
  function pick(i: number): void {
    const entry = entries()[i];
    sound.unlock(); // a restored run may never have seen the join screen
    sound.ui('ok');
    entry?.[1]();
  }
  function leaveOnline(): void {
    invited = '';
    history.replaceState(null, '', location.pathname + location.search);
    title();
  }
  function copyLink(): void {
    const link = `${location.origin}${location.pathname}#${net?.code ?? ''}`;
    navigator.clipboard?.writeText(link).then(() => ui.toast(t.online.copied), () => ui.toast(link));
  }
  function fullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }
  /** Whatever somebody holds down right now must not press anything in the menu that opens */
  function releaseKeys(): void {
    for (const d of inputs.devices) d.menu(performance.now());
  }
  /** by: null if nobody opened it on purpose */
  function pause(by: Device | null): void {
    if (mode !== 'game' && mode !== 'shop') return;
    releaseKeys();
    openMenu(by);
  }
  function openMenu(by: Device | null): void {
    setMode('pause');
    menuOf = by && { seat: seatFor(by), by };
    // Not on the entry above, so that opening and confirming does not change the device
    ui.menuIndex = entries().indexOf(resume);
  }

  const pressed = (m: MenuInput) => m.up || m.down || m.left || m.right || m.confirm || m.alt || m.back || m.extra || m.start;
  function menus(now: number): void {
    const read = new Map<Device, MenuInput>(inputs.devices.map((d) => [d, d.menu(now)]));
    if (inputs.asking) { draw(); return; }
    if (mode === 'title') {
      for (const [d, m] of read) {
        const i = joined.indexOf(d);
        if (i < 0) {
          if (!m.join || joined.length >= MAX_PLAYERS) continue;
          joined.push(d);
          m.confirm = false;
          sound.unlock(); sound.ui('ok'); d.rumble(0.4, 90);
          continue;
        }
        const leaves = !d.connected || (m.back && !busyWithBot(d));
        if (leaves) { joined = joined.filter((x) => x !== d); sound.ui('no'); continue; }
        if ((m.left || m.right) && !busyWithBot(d)) changeCharacter(i, m.right ? 1 : -1);
      }
      keepCursor();
    } else if (mode === 'lobby' && net) {
      for (const [d, m] of read) {
        const i = joined.indexOf(d);
        if (i < 0) {
          if (!m.join || waiting.includes(d) || !net.seats.some(isOpen)) continue;
          net.send({ t: 'add', char: choice(joined.length + waiting.length), profile: profile(d) });
          waiting.push(d);
          m.confirm = false;
          continue;
        }
        if (busyWithBot(d)) continue;
        if (joined.length > 1 && m.back) { net.send({ t: 'drop', pid: net.own[i]! }); joined = joined.filter((x) => x !== d); continue; }
        if (i < net.own.length && !net.running && (m.left || m.right)) changeCharacter(i, m.right ? 1 : -1);
      }
      keepCursor();
    } else if (mode === 'code') {
      // Letters come from the text field, only controllers are read here
      for (const [d, m] of read) {
        if (!(d instanceof Pad)) continue;
        if (m.up || m.down) {
          const old = letters[cursor] ? CODE_ALPHABET.indexOf(letters[cursor]) : -1, n = CODE_ALPHABET.length;
          const next = CODE_ALPHABET[old < 0 ? 0 : (old + (m.up ? n - 1 : 1)) % n]!;
          letters = letters.slice(0, cursor) + next + letters.slice(cursor + 1);
          codeInput.value = letters;
          sound.ui('move');
        }
        if (m.right) cursor = Math.min(letters.length, CODE_LENGTH - 1, cursor + 1);
        if (m.left) cursor = Math.max(0, cursor - 1);
        if (m.confirm || m.start) { submitCode(); return; }
        if (m.back) { setMode('title'); return; }
      }
      ui.code(letters, cursor);
      return;
    } else if (mode === 'catalogue') {
      if (operators().some((d) => catalogue.input(read.get(d)!))) closeCatalogue(); else catalogue.update(now);
      return;
    } else if (mode === 'shop') {
      for (const [d, m] of read) if (m.start && !m.enter && seatFor(d) >= 0) { pause(d); return; }
      for (const { pid, device } of net?.pause ? [] : locals())
        if (sim.phase === 'shop' && sim.players[pid]) ui.shop.input(sim, pid, read.get(device)!, act);
      if (autoplay && !net && sim.phase === 'shop') botShop(sim, 0);
      if (!net && now - shopSince > BOT_SHOP_MS) bots.shop(sim);
      ui.shop.draw(sim, locals(), net?.shopLeft ?? 0);
      return;
    }

    const exit = exits[mode], ingame = PAUSED.has(mode) && !demo;
    if (ingame && !menuOf) {
      const first = inputs.devices.find((d) => pressed(read.get(d)!) && seatFor(d) >= 0);
      if (first) claim(first); // and the press counts already
    }
    for (const d of ingame ? hands() : PAUSED.has(mode) ? operators() : joined) {
      const m = read.get(d)!, n = entries().length;
      if (!n) break;
      if (m.up || m.down) { ui.menuIndex = (ui.menuIndex + (m.down ? 1 : n - 1)) % n; cursorOf = d; sound.ui('move'); }
      if (onCard() && d !== cursorOf) continue;
      const leaves = (m.start && !m.enter) || (m.back && mode !== 'pause');
      if (exit && leaves) { exit(); break; }
      const [, , change, drop] = entries()[ui.menuIndex] ?? [];
      if (drop && m.back) { drop(); sound.ui('no'); break; }
      if (change && (m.left || m.right)) { change(m.right ? 1 : -1); sound.ui('move'); }
      // Short lock so that holding fire while dying does not restart right away
      if ((m.confirm || m.start) && (mode !== 'over' || now - overAt > 900)) { pick(ui.menuIndex); break; }
      if (m.up || m.down || m.left || m.right) break; // two devices can share a key
    }
    draw();
  }

  /** Below the seats of the lobby: what the host has chosen, and what is missing for the arena */
  function settingsText({ host, settings: chosen }: NetGame): string {
    if (chosen.mode === 'arena' && fighters() < 2) return t.arena.needTwo;
    if (host) return chosen.mode === 'arena' ? t.arena.about : '';
    return chosen.mode === 'arena' ? t.arena.summary(chosen.rounds) : t.setup.summary(onOff(chosen.friendlyFire));
  }

  /** Shows the entries of the current menu */
  function draw(): void {
    const inMenu = mode === 'title' || mode === 'lobby' ? entries().slice(0, entries().length - botEntries().length) : entries(), labels = inMenu.map((e) => e[0]);
    const shown = (): Team => ({ bots: team(), change: mayChangeBots(), at: mayChangeBots() ? cursorAtBot() : -1, by: cursorOf });
    if (PAUSED.has(mode)) {
      // Online the others can have paused before us. Then closing this menu does not continue the game.
      const by = net?.pause?.by, others = by !== undefined && !net!.own.includes(by);
      ui.menuHead(menuOf && locals().length > 1 ? locals()[menuOf.seat]!.pid : null, !net || demo ? '' : others ? `${t.online.pausedBy(ui.name(by))}. ${t.online.closeAndWait}` : t.online.pausedForAll);
    }
    switch (mode) {
      case 'title': ui.title(joined, inputs.devices, choices(), shown(), best, labels, layouts, { text: lonely() ? t.arena.needTwo : settings.mode === 'arena' ? t.arena.about : t.title.joinFirst, urgent: lonely() }); break;
      case 'lobby': {
        if (!net) break;
        const summary = settingsText(net);
        ui.lobby(net.code, net.seats, net.chars, net.profiles, locals(), shown(), labels, summary);
        break;
      }
      case 'pause': ui.pause(labels); break;
      case 'settings': ui.settings(labels, inputs.devices.filter((d) => isPad(d) && d.connected).length); break;
      case 'graphics': ui.graphics(labels); break;
      case 'controls': ui.controls(editing, layouts, asking, labels[0]!, labels.slice(-2)); break;
      case 'over': ui.over(sim, record, labels); break;
    }
  }

  /** Switches between fighting, shop and game over to match the state of the game. */
  function followPhase(): void {
    if (demo || (mode !== 'game' && mode !== 'shop')) return;
    if (sim.phase === 'shop') {
      if (shopWave !== sim.wave) { shopWave = sim.wave; shopSince = performance.now(); ui.shop.open(sim, locals()); }
      if (mode !== 'shop') { releaseKeys(); setMode('shop'); }
    } else if (sim.phase === 'over') {
      // With computer players helping it would not be the same record
      record = sim.wave > best && !stress && !sim.arena && !isLabRun() && !sim.players.some((p) => p.cpu);
      if (record) { best = sim.wave; store.set('best', String(best)); }
      overAt = performance.now();
      forgetRun();
      setMode('over');
    } else if (mode === 'shop') setMode('game');
  }

  /** Online: tells the server about our menu, closes it when the game goes on without us, and shows who has paused. */
  function followPause(): void {
    if (!net || demo) { ui.hold(!demo && startsIn > 0 && mode === 'game' ? { by: 0, countdown: Math.ceil(startsIn) } : null, startText()); return; }
    if (net.menuOver && PAUSED.has(mode)) setMode('game');
    const open = PAUSED.has(mode), missing = joined.findIndex((d) => !d.connected), { own, pause } = net;
    // A menu without an owner stands for the player whose controller is missing
    net.setMenu(open ? own[menuOf?.seat ?? Math.max(0, missing)] ?? null : null);
    ui.hold(pause && (pause.countdown || !(open || own.includes(pause.by))) ? pause : null, startText());
  }

  // ── Rounds of the arena ──────────────────────────────────────────

  /** A round is about to begin */
  const isFresh = () => !demo && !!sim.arena && sim.phase === 'wave' && sim.arena.t === 0;
  const startText = () => (isFresh() ? `<h2>${roundName(sim)}</h2><span>${t.arena.lastStanding}</span>` : '');
  /** Counts down before every round on this screen, and announces the ring */
  function followRound(dt: number): void {
    if (demo || !sim.arena) return;
    if (sim.phase === 'wave' && ringCloses(sim.arena) && warned !== sim.wave) { warned = sim.wave; ui.banner(t.arena.ringCloses, t.arena.stayInside, true); }
    if (net || mode !== 'game') return;
    if (isFresh() && counted !== sim.wave) { counted = sim.wave; startsIn = ARENA.countdown; }
    else startsIn = Math.max(0, startsIn - dt);
  }

  /** Passes game events on to graphics, sound, rumble and banners. */
  function react(events: readonly GameEvent[]): void {
    if (!events.length) return;
    renderer.handle(events, sim);
    if (demo) return;
    sound.play(events);
    const own = locals();
    for (const e of events) {
      switch (e.t) {
        case 'wave': if (!sim.arena) ui.banner(t.hud.wave(e.n), e.boss ? t.hud.boss : t.hud.zombies(sim.remaining)); break;
        case 'cleared': if (sim.arena) ui.banner(roundWinner(sim), '', true); else ui.banner(t.hud.cleared, t.hud.shopOpens); break;
        case 'frag': ui.frag(e.player, e.by, own.some((l) => l.pid === e.by) ? e.gold : 0); break;
        case 'fury': ui.banner(t.hud.fury, t.hud.furyHint); break;
        case 'buy': if (own.some((l) => l.pid === e.player)) sound.ui(e.ok ? 'ok' : 'no'); break;
        case 'hurt': own.find((l) => l.pid === e.player)?.device.rumble(0.7, 160); break;
      }
    }
  }

  // ── Browser events ───────────────────────────────────────────────

  addEventListener('resize', () => {
    renderer.setGraphics(graphics); // the device scale changes with the zoom of the browser, too
    ui.resized();
    showcase.resized();
    if (mode === 'catalogue') catalogue.resized();
  });
  // Some phones move the page to show what is typed into. It has to be back afterwards.
  addEventListener('scroll', () => scrollTo(0, 0));
  addEventListener('pointerdown', () => sound.unlock());
  addEventListener('keydown', () => sound.unlock());
  addEventListener('gamepaddisconnected', (e) => { if (joined.some((d) => d instanceof Pad && d.index === e.gamepad.index)) pause(null); });
  // Online a bot takes over while the tab is hidden, a local game has to wait
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (!stress && !net) pause(null);
    saveRun();
  });
  addEventListener('pagehide', saveRun);
  inputs.onKey = (code) => {
    // A key that somebody plays with does nothing else
    if (inputs.binds(joined, code)) return;
    if (code === 'F3') { debug = !debug; debugEl.textContent = ''; }
    if (code === 'KeyM') sound.toggle();
    if (code === 'KeyF') fullscreen();
    if (mode !== 'game') return;
    if (code === SHOWCASE_KEY) showcase.toggle();
    if (code === BROWSE_KEYS[0]) showcase.browse(-1);
    if (code === BROWSE_KEYS[1]) showcase.browse(1);
  };
  for (const id of ['titleList', 'lobbyList', 'pauseList', 'settingsList', 'graphicsList', 'controlsList', 'overList'])
    document.getElementById(id)!.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-i]');
      if (!b) return;
      b.blur(); // Space and Enter belong to the game, not to the button clicked last
      const i = Number(b.dataset.i);
      if (!PAUSED.has(mode)) { pick(i); return; }
      if (!mayClick()) return;
      ui.menuIndex = i; // go on from there with the keys
      if (!demo && !menuOf && seatFor(inputs.keyboard) >= 0) claim(inputs.keyboard);
      pick(ui.menuIndex);
    });
  /** The buttons on the cards by data-do */
  const cardButtons: Record<string, (data: DOMStringMap) => void> = {
    // On the title screen seats are this screen's players, in the lobby player ids
    seat: ({ seat, step }) => { const i = mode === 'lobby' ? net?.own.indexOf(Number(seat)) ?? -1 : Number(seat); if (i >= 0) changeCharacter(i, Number(step)); },
    add: addBot,
    remove: ({ bot }) => removeBot(Number(bot)),
    skill: ({ bot, skill }) => changeBot(Number(bot), { skill: skill as BotChoice['skill'] }),
    char: ({ bot, step }) => stepBot(Number(bot), Number(step)),
  };
  for (const id of ['slots', 'lobbySeats'])
    document.getElementById(id)!.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-do]');
      if (!b) return;
      b.blur();
      if (b.dataset.do !== 'seat') sound.ui('ok');
      cardButtons[b.dataset.do!]!(b.dataset);
    });
  for (const id of ['slots', 'lobbySeats']) {
    const box = document.getElementById(id)!;
    const field = (e: Event) => (e.target instanceof HTMLInputElement ? e.target : null);
    box.addEventListener('change', (e) => {
      const input = field(e), d = joined.find((x) => x.id === input?.dataset.device);
      if (input && d) { rename(d, input.value); sendProfile(d); input.value = deviceName(d); }
    });
    box.addEventListener('keydown', (e) => {
      const input = field(e), d = joined.find((x) => x.id === input?.dataset.device);
      if (!input || !d || e.isComposing) return;
      if (e.key === 'Escape') input.value = deviceName(d);
      if (e.key === 'Escape' || e.key === 'Enter') input.blur();
    });
  }
  document.getElementById('shopCols')!.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    target.closest('button')?.blur();
    if (!net?.pause) ui.shop.click(sim, target, act);
  });
  document.getElementById('shopCols')!.addEventListener('mousemove', (e) => { if (!net?.pause) ui.shop.hover(sim, e); });
  codeInput.addEventListener('input', () => { letters = codeInput.value = normalizeCode(codeInput.value); cursor = Math.min(letters.length, CODE_LENGTH - 1); });
  codeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitCode(); else if (e.key === 'Escape') { codeInput.blur(); setMode('title'); } });
  document.getElementById('codeJoin')!.addEventListener('click', submitCode);
  document.getElementById('codeBack')!.addEventListener('click', () => setMode('title'));
  addEventListener('hashchange', () => { if (!net) { invited = normalizeCode(location.hash.slice(1)); if (mode === 'title' && invited) ui.menuIndex = 2; } });

  // ── Main loop ────────────────────────────────────────────────────

  function readLocal(): PlayerInput[] {
    return locals().map(({ pid, device }, i) => {
      if (mode !== 'game' || net?.pause) return NEUTRAL;
      if (autoplay && i === 0) return botInput(sim, pid);
      // The demo of the lab plays for the first player
      return i === 0 ? showcase.drive(sim, device.consume()) : device.consume();
    });
  }

  function frame(now: number): void {
    requestAnimationFrame(frame);
    if (!limiter.ready(now, graphics.fps)) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    inputs.keyboard.origin = playing() ? renderer.onScreen(locals()[mouseSeat()]?.pid ?? -1) : null;
    fps += (1 / Math.max(dt, 0.001) - fps) * 0.05;
    inputs.poll(joined);
    // The owner's controller is gone: somebody else has to be able to close the menu
    if (menuOf && !menuOf.by.connected && !joined[menuOf.seat]?.connected) { inputs.cancel(); setOwner(null); }
    if (!demo && !net) reclaimPads();
    if (mode === 'game') { for (const d of inputs.devices) if (d.startPressed() && seatFor(d) >= 0) { pause(d); break; } }
    if (mode !== 'game') menus(now);
    else if (net?.pause || startsIn > 0) for (const d of inputs.devices) d.menu(now); // what is pressed in a pause does nothing later
    followRound(dt);
    followPause();

    let alpha = 1;
    const t0 = performance.now();
    if (net && playing()) {
      alpha = net.update(dt, readLocal);
      react(net.takeEvents());
    } else if (demo || (mode === 'game' && startsIn <= 0)) {
      acc = Math.min(acc + dt, TICK * 5);
      while (acc >= TICK && (demo || sim.phase === 'wave' || sim.phase === 'cleared')) {
        acc -= TICK;
        sim.step(demo ? sim.players.map((p) => botInput(sim, p.id)) : bots.drive(sim, readLocal()));
        if (demo && sim.phase === 'shop') sim.players.forEach((p) => botShop(sim, p.id));
      }
      alpha = Math.min(1, acc / TICK);
    }
    if (!net || demo) { const ev = sim.events; sim.events = []; react(ev); }
    followPhase();
    simMs += (performance.now() - t0 - simMs) * 0.05;

    const t1 = performance.now();
    renderer.render(sim, alpha, held() ? 0 : dt);
    drawMs += (performance.now() - t1 - drawMs) * 0.05;
    if (playing()) ui.hud(sim, locals(), net?.bots ?? new Set());
    labPanel.update(playing() && mode === 'game' ? sim : null, locals(), now);
    showcase.update(playing() && mode === 'game' ? sim : null, locals(), now);
    sound.intensity = playing() && (sim.phase === 'wave' || sim.phase === 'cleared') && !held() && (mode === 'game' || !!net) ? Math.min(1, sim.arena ? 0.6 : 0.3 + sim.remaining / 90) : 0;
    sound.music();
    if (now - savedAt >= SAVE_EVERY) { savedAt = now; saveRun(); }
    // Count real frames and update twice per second, so the number stays readable
    frames++;
    if (now - framesSince >= 500) {
      if (showFps && !debug) debugEl.textContent = `${Math.round((frames * 1000) / (now - framesSince))} FPS`;
      frames = 0;
      framesSince = now;
    }
    if (debug) debugEl.textContent = `${fps.toFixed(0)} fps · logic ${simMs.toFixed(1)} ms · graphics ${drawMs.toFixed(1)} ms · ${sim.zn} zombies · ${sim.bn} bullets · ${renderer.effectCount} effects · ${renderer.backend}${net ? ` · ping ${(net.rtt * 1000).toFixed(0)} ms · correction ${net.correction.toFixed(1)}` : ''}`;
  }

  await pictures;
  // With an invite in the address the player came to join, the saved run waits
  if (throwaway || invited.length === CODE_LENGTH || !restoreRun()) title();
  if (tryOut) { joined = [inputs.keyboard]; startLab([toCharacter(tryOut)]); }
  if (stress || autoplay) { joined = [inputs.devices[0]!]; if (invited) goOnline(invited); else startLocal(); }
  // Read access for automated tests
  Object.assign(window, { __ROTBOX__: {
    get sim() { return sim; }, get mode() { return mode; }, get net() { return net; }, get perf() { return { fps, simMs, drawMs, backend: renderer.backend }; },
  } });
  document.body.classList.add('loaded');
  requestAnimationFrame(frame);
}

boot().catch((e: unknown) => {
  console.error(e);
  const box = document.getElementById('fail')!;
  box.hidden = false;
  box.querySelector('pre')!.textContent = String(e);
});
