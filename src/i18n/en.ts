/** English texts. This file defines the shape every other language has to follow. */
import type { BotSkill } from '../sim/bot';
import type { Action } from '../controls';
import type { AbilityId, CharacterId, Feed, ItemId, PassiveId, Stats, WeaponId } from '../sim/content';

interface Described { name: string; desc: string }
interface Profile extends Described { plus: string[]; minus: string[] }
/** reloading: shown while it happens, gauge: what is left, amount: what a full weapon holds */
interface FeedText { reloading: string; gauge: (left: string, full: string) => string; amount: (full: string) => string }

const gauge = (left: string, full: string) => `${left}/${full}`;
const feeds: Record<Feed, FeedText> = {
  magazine: { reloading: 'Reloading', gauge, amount: (n) => `${n} rounds` },
  shells: { reloading: 'Loading shells', gauge, amount: (n) => `${n} shells` },
  rounds: { reloading: 'Loading rounds', gauge, amount: (n) => `${n} rounds` },
  grenades: { reloading: 'Loading grenades', gauge, amount: (n) => `${n} grenades` },
  tank: { reloading: 'Changing tank', gauge: (left, full) => `${left} / ${full} l`, amount: (n) => `${n} l` },
  belt: { reloading: 'New belt', gauge, amount: (n) => `${n}-round belt` },
};

const actions: Record<Action, string> = {
  up: 'Walk up', left: 'Walk left', down: 'Walk down', right: 'Walk right', aimUp: 'Aim up', aimLeft: 'Aim left', aimDown: 'Aim down', aimRight: 'Aim right',
  primary: 'Primary weapon', secondary: 'Secondary weapon', ability1: 'Utility', ability2: 'Special', reload: 'Reload',
};

const skills: Record<BotSkill, string> = { easy: 'easy', normal: 'normal', hard: 'hard' };

const weapons: Record<WeaponId, Described> = {
  pistol: { name: 'Pistol', desc: 'Reliable and precise.' },
  smg: { name: 'Submachine Gun', desc: 'Fast, but it spreads.' },
  shotgun: { name: 'Shotgun', desc: 'Clears the way. Strongest up close.' },
  rifle: { name: 'Hunting Rifle', desc: 'Punches through whole rows.' },
  flamer: { name: 'Flamethrower', desc: 'Short range, hits everything.' },
  launcher: { name: 'Grenade Launcher', desc: 'Explodes on impact.' },
  minigun: { name: 'Minigun', desc: 'A hail of lead. Slows you down.' },
  bat: { name: 'Baseball Bat', desc: 'Slow. Pushes zombies back from tier II on.' },
  machete: { name: 'Machete', desc: 'Quick, short slashes.' },
  sledge: { name: 'Sledgehammer', desc: 'Slow, wide and heavy.' },
  chainsaw: { name: 'Chainsaw', desc: 'Constant damage right in front of you.' },
  katana: { name: 'Katana', desc: 'Wide cut, high damage.' },
};

const abilities: Record<AbilityId, Described> = {
  dash: { name: 'Dash', desc: 'A lightning-fast leap where you are walking. You are invulnerable meanwhile.' },
  roll: { name: 'Dive Roll', desc: 'A long tumble where you are walking. Invulnerable at first, then you need a moment to get up.' },
  ram: { name: 'Ram', desc: 'Charge straight ahead and knock over everything in the way. You are invulnerable meanwhile.' },
  blink: { name: 'Teleporter', desc: 'Jump to another place in the direction you are walking, right through crowds and walls.' },
  vanish: { name: 'Vanish', desc: 'Zombies cannot see you for 3 seconds, but you cannot attack. Press again to show up earlier.' },
  knives: { name: 'Throwing Knives', desc: 'A fan of seven knives. Counts as melee.' },
  grenade: { name: 'Grenade', desc: 'Tap for a short throw, hold the key to throw further.' },
  shockwave: { name: 'Shockwave', desc: 'Knocks everything around you back and stuns it briefly.' },
  mine: { name: 'Powder Keg', desc: 'Drops a barrel. Shoot it.' },
  rage: { name: 'Adrenaline', desc: 'Move and attack faster for 5 seconds.' },
  turret: { name: 'Turret', desc: 'Sets up a turret for 12 seconds.' },
};

const characters: Record<CharacterId, Profile> = {
  survivor: { name: 'All-Rounder', desc: 'A bit of everything.', plus: ['Gun and bat', 'Gets more coins'], minus: ['No special strength'] },
  acrobat: { name: 'Acrobat', desc: 'Never stands still.', plus: ['Very fast', 'Dodges some hits'], minus: ['Little health', 'Less knockback'] },
  tank: { name: 'Bulldozer', desc: 'Walks right into the crowd.', plus: ['Lots of health and armor', 'Whoever bites gets hurt'], minus: ['Slow', 'Weak with guns'] },
  gunner: { name: 'Gunner', desc: 'Why get close?', plus: ['Two guns', 'Kills bring back ammunition'], minus: ['Weak in melee', 'Less health'] },
  engineer: { name: 'Tinkerer', desc: 'Lets the machines do the work.', plus: ['Teleporter and turret', 'Kills recharge abilities'], minus: ['Attacks slower', 'Weak in melee'] },
  ninja: { name: 'Ninja', desc: 'Now you see me.', plus: ['Fast, strong in melee', 'Strikes hard after vanishing'], minus: ['Little health', 'Weak with guns'] },
};

const passives: Record<PassiveId, Described> = {
  haggler: { name: 'Haggler', desc: 'You get 12% more coins.' },
  nimble: { name: 'Nimble', desc: 'You avoid 15% of all hits.' },
  spikes: { name: 'Spikes', desc: 'Whoever hurts you gets hurt, and everybody next to them.' },
  scavenger: { name: 'Scavenger', desc: 'Every fifth kill or so puts some rounds back into your gun.' },
  overcharge: { name: 'Overcharge', desc: 'Every kill recharges your abilities a little, the turret counts.' },
  ambusher: { name: 'Ambush', desc: 'Double damage for a moment after you show up again.' },
};

const items: Record<ItemId, string> = {
  steak: 'Old Steak', boots: 'Running Shoes', scope: 'Scope', gloves: 'Boxing Gloves', coffee: 'Cold Coffee', magnet: 'Magnet',
  plate: 'Tin Plate', plaster: 'Box of Plasters', clover: 'Clover', dice: 'Loaded Dice', watch: 'Pocket Watch', leech: 'Leech',
  piggy: 'Piggy Bank', gunpowder: 'Gunpowder', spring: 'Steel Spring', vest: 'Body Armor', apbullets: 'Steel Core', energy: 'Energy Drink',
  heart: 'Second Heart', berserk: 'Berserker Mask', sniper: 'Sniper Diploma', glass: 'Glass Cannon', exo: 'Exoskeleton', brain: 'Brain in a Jar', cactus: 'Cactus', feather: 'Lucky Feather', pouch: 'Ammo Pouch', mask: 'Theater Mask', battery: 'Car Battery', phoenix: 'Phoenix Feather', supply: 'Endless Supply',
};

const stats: Record<keyof Stats, string> = {
  maxHp: 'Max health', regen: 'Regeneration', armor: 'Armor', speed: 'Speed', damage: 'Damage', ranged: 'Ranged', melee: 'Melee',
  attackSpeed: 'Attack speed', crit: 'Crit chance', cooldown: 'Cooldown', lifesteal: 'Lifesteal', pickup: 'Pickup radius', greed: 'Loot',
  luck: 'Luck', knock: 'Knockback', pierce: 'Piercing', endless: 'Never reload',
  dodge: 'dodge chance', thorns: 'thorns', ambush: 'damage after the utility', recharge: 'recharge per kill', refund: 'ammunition from kills', secondWind: 'deadly hits survived per wave',
};

export const en = {
  locale: 'en-US',
  languageName: 'English',
  weapons, abilities, characters, passives, items, stats, feeds,
  actions,
  rarity: ['Common', 'Rare', 'Epic', 'Legendary'],

  title: {
    lead: 'Move. Aim. Clean up. Go shopping. And then there are more of them.',
    free: 'Free',
    joinHint: (pad: string, kb1: string, kb2: string) => `${pad} on a controller<br>${kb1} or ${kb2} on the keyboard`,
    joinMouse: 'Click here for keyboard + mouse',
    leave: 'leave',
    pads: (n: number) => (n === 1 ? '1 controller detected' : `${n} controllers detected`),
    noPads: 'Controller? Press any button once so the browser can see it.',
    joinFirst: 'Everyone at this screen joins first, then pick a mode.',
    best: (wave: number) => `Personal best: wave ${wave}`,
    playLocal: 'Play on this screen',
    createOnline: 'Create online game',
    joinOnline: 'Join online game',
    language: 'Language',
    lab: 'Lab',
  },
  setup: {
    title: 'New game',
    start: 'Start',
    friendlyFire: 'Friendly fire',
    bots: 'Bots',
    skill: 'Bot skill',
    skills,
    back: 'Back',
    summary: (friendlyFire: string, bots: number, skill: string) => `Friendly fire ${friendlyFire} · Bots: ${bots}${bots ? ` (${skill})` : ''}`,
  },
  keys: {
    move: 'Move', aim: 'Aim', pause: 'Pause', controller: 'Controller', leftStick: 'Left stick', rightStick: 'Right stick', facing: 'Where you walk', mouse: 'Mouse',
  },
  /** Keys that carry a word instead of a letter, by their name in the browser */
  keyNames: {
    Space: 'Space', MouseLeft: 'Mouse L', MouseMiddle: 'Mouse wheel', MouseRight: 'Mouse R', ShiftLeft: 'Shift', AltLeft: 'Alt', ShiftRight: 'Right Shift', Tab: 'Tab', CapsLock: 'Caps Lock', Backspace: 'Backspace',
    Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'Page up', PageDown: 'Page down',
  },
  devices: { kb1: 'Keyboard WASD', kb2: 'Keyboard arrows', kbm: 'Keyboard + mouse', pad: (n: number) => `Controller ${n}` },

  online: {
    enterCode: 'Enter the game code',
    codeHint: 'Type it, or use the stick: up/down changes a letter, left/right moves on.',
    join: 'Join',
    back: 'Back',
    lobby: 'Online game',
    share: 'Share this code or the link. Friends can also join while the game is running.',
    copy: 'Copy link',
    copied: 'Link copied',
    start: 'Start game',
    leave: 'Leave game',
    here: 'at this screen',
    remote: 'online',
    away: 'disconnected',
    addHint: (key: string) => `${key} adds another player at this screen`,
    connecting: 'Connecting …',
    reconnecting: 'Connection lost. Reconnecting …',
    joined: (n: number) => `Player ${n} joined`,
    left: (n: number) => `Player ${n} left`,
    dropped: (n: number) => `Player ${n} lost connection, a bot takes over`,
    returned: (n: number) => `Player ${n} is back`,
    keepsRunning: 'The online game keeps running.',
    errors: {
      notFound: 'There is no game with this code.',
      full: 'This game is full.',
      version: 'A new version is available. Please reload the page.',
      busy: 'The server is full right now. Please try again later.',
      unreachable: 'The game server cannot be reached.',
      lost: 'The connection to the game was lost.',
      closed: 'The game was closed.',
    },
  },

  hud: {
    dodged: 'Dodged!',
    seconds: (v: string) => `${v} s`,
    wave: (n: number) => `Wave ${n}`,
    left: (n: number) => `${n} left`,
    cleared: 'Cleared!',
    down: 'Down, back after the wave',
    zombies: (n: number) => `${n} zombies`,
    boss: 'The Box is coming!',
    shopOpens: 'The shop is opening', fury: 'They have had enough', furyHint: 'Zombies are getting faster',
    player: (n: number) => `Player ${n}`,
    short: (n: number) => `P${n}`,
    bot: 'Bot',
  },

  shop: {
    title: (wave: number) => `Wave ${wave} survived`,
    next: (wave: number) => `Up next: wave ${wave}`,
    nextBoss: 'Up next: The Box. Gear up well.',
    timeLeft: (s: number) => `${s} s left`,
    health: (now: number, max: number) => `${now} / ${max} health`,
    reroll: 'Reroll',
    ready: 'Ready',
    waiting: 'Waiting for the others …',
    sold: 'Sold',
    buy: 'buy',
    replaces: (what: string) => `replaces ${what}`,
    medkit: { name: 'First Aid Kit', tag: 'Health', desc: 'Restores 35% of your health.' },
    melee: 'Melee', ranged: 'Ranged', ability: 'Ability',
    upgrade: 'Upgrade.',
    weaponStats: (damage: string, rate: string) => `${damage} damage, ${rate}/s`,
    cooldown: (s: number) => `${s} s cooldown`,
    reloadTime: (s: string) => `${s} s reload`,
    perRound: (s: string) => `${s} s each`,
    team: 'Team',
  },

  settings: {
    title: 'Settings',
    plays: (player: string) => `${player} plays with`,
    keys: 'Change keys',
    back: 'Back',
    keysTitle: 'Keys',
    keysFor: 'Keys for',
    hint: 'Pick a line, then press the new key or button. Esc or Start cancels. In menus the usual keys keep working.',
    press: 'press a key …',
    pressPad: 'press a button …',
    reset: 'Reset these keys',
    refused: 'The menus or the browser need this key.',
    rival: (key: string, device: string) => `${key} already belongs to: ${device}`,
  },

  graphics: {
    title: 'Graphics',
    limit: 'FPS limit', display: 'display',
    resolution: 'Resolution',
    effects: 'Effects', levels: { high: 'high', low: 'low' },
    hint: 'Too slow? Lower the resolution first. A limit makes slow computers steadier and saves battery.',
  },

  menu: {
    pause: 'Paused', menu: 'Menu', resume: 'Resume', sound: 'Sound', shake: 'Screen shake', fps: 'FPS counter', fullscreen: 'Fullscreen', toTitle: 'Main menu',
    on: 'on', off: 'off', again: 'Play again',
  },

  over: {
    title: 'Overrun',
    record: 'New personal best: ',
    summary: (wave: number, time: string) => `wave ${wave} after ${time} minutes of fighting`,
    kills: 'Kills', damage: 'Damage',
  },

  /** Same order as ZOMBIES in src/sim/content.ts */
  enemies: ['Walker', 'Runner', 'Spitter', 'Bloater', 'Brute', 'The Box'],

  lab: {
    player: 'Player',
    character: 'Character',
    weapon: (n: number) => `Weapon ${n}`,
    ability: (n: number): string => (n === 1 ? 'Utility' : 'Special'),
    enemies: 'Add enemies',
    wave: 'Wave strength',
    items: 'Items',
    invulnerable: 'Invulnerable',
    frozen: 'Freeze enemies',
    endless: 'Endless respawn',
    unlimited: 'Unlimited ammunition',
    clear: 'Clear enemies',
    refill: 'Heal and recharge',
    reset: 'Reset all',
    dps: 'Damage per second (5 s)',
    total: 'Total damage',
    kills: 'Kills',
    killTime: 'Last kill took',
    alive: 'Enemies alive',
    down: 'Down, back in a moment',
    seconds: (s: string) => `${s} s`,
    opponents: 'Computer opponents',
    addOpponent: 'Add opponent',
    removeOpponent: 'Remove opponent',
    opponent: (n: number) => `CPU ${n}`,
    score: 'Kills: players : opponents',
    opponentDamage: 'Damage to opponents',
    note: 'All players together. Overkill does not count.',
  },

  fail: {
    title: 'Rotbox could not start',
    text: 'Your browser needs WebGL. Turn on hardware acceleration or try a current version of Chrome, Edge or Firefox.',
  },
};

export type Messages = typeof en;
