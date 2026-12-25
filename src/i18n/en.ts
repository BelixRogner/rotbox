/** English texts. This file defines the shape every other language has to follow. */
import type { BotSkill } from '../sim/bot';
import type { Action } from '../controls';
import type { AbilityId, CharacterId, Feed, ItemId, Stats, WeaponId } from '../sim/content';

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
  primary: 'Primary weapon', secondary: 'Secondary weapon', ability1: 'Ability 1', ability2: 'Ability 2', reload: 'Reload',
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
  grenade: { name: 'Grenade', desc: 'Tap for a short throw, hold the key to throw further.' },
  shockwave: { name: 'Shockwave', desc: 'Knocks everything around you back and stuns it briefly.' },
  mine: { name: 'Powder Keg', desc: 'Drops a barrel. Shoot it.' },
  rage: { name: 'Adrenaline', desc: 'Move and attack faster for 5 seconds.' },
  turret: { name: 'Turret', desc: 'Sets up a turret for 12 seconds.' },
};

const characters: Record<CharacterId, Profile> = {
  survivor: { name: 'All-Rounder', desc: 'A bit of everything.', plus: ['Gun and bat', 'Dash and grenade'], minus: ['No special strength'] },
  acrobat: { name: 'Acrobat', desc: 'Never stands still.', plus: ['Very fast', 'Dive Roll'], minus: ['Little health', 'Less knockback'] },
  tank: { name: 'Bulldozer', desc: 'Walks right into the crowd.', plus: ['Lots of health and armor', 'Sledgehammer and Shockwave'], minus: ['Slow', 'Weak with guns'] },
  gunner: { name: 'Gunner', desc: 'Why get close?', plus: ['Two guns', 'Better at range, Dive Roll'], minus: ['Weak in melee', 'Less health'] },
  engineer: { name: 'Tinkerer', desc: 'Lets the machines do the work.', plus: ['Turret and Powder Keg', 'Recharges faster'], minus: ['Attacks slower, weak in melee', 'No way to escape'] },
};

const items: Record<ItemId, string> = {
  steak: 'Old Steak', boots: 'Running Shoes', scope: 'Scope', gloves: 'Boxing Gloves', coffee: 'Cold Coffee', magnet: 'Magnet',
  plate: 'Tin Plate', plaster: 'Box of Plasters', clover: 'Clover', dice: 'Loaded Dice', watch: 'Pocket Watch', leech: 'Leech',
  piggy: 'Piggy Bank', gunpowder: 'Gunpowder', spring: 'Steel Spring', vest: 'Body Armor', apbullets: 'Steel Core', energy: 'Energy Drink',
  heart: 'Second Heart', berserk: 'Berserker Mask', sniper: 'Sniper Diploma', glass: 'Glass Cannon', exo: 'Exoskeleton', brain: 'Brain in a Jar', supply: 'Endless Supply',
};

/** Shown in the catalogue */
const itemDescs: Record<ItemId, string> = {
  steak: 'Past its date, but filling. The extra health is there at once.',
  boots: 'You walk faster. Mostly away.',
  scope: 'Guns and turrets hit harder.',
  gloves: 'Everything you swing hits harder.',
  coffee: 'You attack faster, but slowly lose health.',
  magnet: 'Coins come to you from further away.',
  plate: 'Softens every hit. Weighs a bit.',
  plaster: 'Heals you slowly, all the time.',
  clover: 'The shop has rare things more often.',
  dice: 'More weapon hits deal double damage.',
  watch: 'Abilities are ready again sooner.',
  leech: 'A little of the damage you deal comes back as health.',
  piggy: 'Coins and wave bonuses are worth more to you.',
  gunpowder: 'Weapons and abilities hit harder, except for the Powder Keg.',
  spring: 'Your weapons push zombies back further, and melee hits harder.',
  vest: 'Less damage from every hit, and more health.',
  apbullets: 'Bullets go through one more zombie. Does nothing for explosives.',
  energy: 'You walk and attack faster. Costs some health.',
  heart: 'A lot more health, and it slowly grows back.',
  berserk: 'For those who like it close. Guns get weaker.',
  sniper: 'Keep your distance. Melee gets weaker.',
  glass: 'Hits very hard, breaks very easily.',
  exo: 'Tougher, faster, stronger. No catch.',
  brain: 'Thinks along: abilities recharge much faster, attacks are quicker, the shop gets better.',
  supply: 'Your guns never run empty again. One is enough.',
};

const stats: Record<keyof Stats, string> = {
  maxHp: 'Max health', regen: 'Regeneration', armor: 'Armor', speed: 'Speed', damage: 'Damage', ranged: 'Ranged', melee: 'Melee',
  attackSpeed: 'Attack speed', crit: 'Crit chance', cooldown: 'Cooldown', lifesteal: 'Lifesteal', pickup: 'Pickup radius', greed: 'Loot',
  luck: 'Luck', knock: 'Knockback', pierce: 'Piercing', endless: 'Never reload',
};

export const en = {
  locale: 'en-US',
  languageName: 'English',
  weapons, abilities, characters, items, itemDescs, stats, feeds,
  actions,
  rarity: ['Common', 'Rare', 'Epic', 'Legendary'],

  title: {
    lead: 'Move. Aim. Clean up. Go shopping. And then there are more of them.',
    free: 'Free',
    name: 'Your name',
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
    move: 'Move', aim: 'Aim', menu: 'Menu', leftStick: 'Left stick', rightStick: 'Right stick', mouse: 'Mouse',
  },
  /** Keys that carry a word instead of a letter, by their name in the browser */
  keyNames: {
    Space: 'Space', MouseLeft: 'Mouse L', MouseMiddle: 'Mouse wheel', MouseRight: 'Mouse R', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', Tab: 'Tab', CapsLock: 'Caps Lock', Backspace: 'Backspace',
    Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'Page up', PageDown: 'Page down',
  },
  devices: { pad: 'Controller', keyboard: 'Keyboard', padNumber: (n: number) => `Controller ${n}` },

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
    addHint: 'Another player at this screen:',
    connecting: 'Connecting …',
    reconnecting: 'Connection lost. Reconnecting …',
    joined: (who: string) => `${who} joined`,
    left: (who: string) => `${who} left`,
    dropped: (who: string) => `${who} lost connection, a bot takes over`,
    returned: (who: string) => `${who} is back`,
    pausedForAll: 'Paused for everybody. The game goes on when you continue.',
    pausedBy: (who: string) => `Paused by ${who}`,
    hasToContinue: (who: string) => `The game goes on as soon as ${who} continues.`,
    closeAndWait: 'Close your menu and wait.',
    goesOn: 'Get ready',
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
    press: 'press a key or mouse button …',
    pressPad: 'press a button …',
    reset: 'Reset these keys',
    refused: 'The menus or the browser need this key.',
    openMenu: 'Open the menu',
  },

  menu: {
    pause: 'Paused', whose: (who: string) => `Menu of ${who}`, device: 'Play with', resume: 'Resume', sound: 'Sound', shake: 'Screen shake', aim: 'Aiming', aimManual: 'manual', aimAuto: 'automatic', fps: 'FPS counter', fullscreen: 'Fullscreen', toTitle: 'Main menu',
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
  enemyDescs: [
    'Slow and simple, but never alone.',
    'Fast. Zigzags as soon as it sees you.',
    'Keeps its distance and spits acid. Melee weapons swat it away.',
    'Bursts when it dies and hurts everybody close by, zombies too.',
    'Stops, takes aim and charges. Hard to push back.',
    'Charges like a Brute, then sprays acid all around.',
  ],

  catalogue: {
    title: 'Catalog',
    back: 'Back',
    hint: 'Up and down scroll, left and right change the section.',
    sections: { characters: 'Characters', weapons: 'Weapons', abilities: 'Abilities', items: 'Items', enemies: 'Enemies' },
    notes: {
      characters: (health: string, crit: string) => `Everybody starts with ${health} health and a crit chance of ${crit}%. The values show what is different.`,
      weapons: (width: string) => `Against one target with every pellet hitting, without items and critical hits. Explosions do half the damage at their edge. Distances are measured from the character, who is ${width} wide. Prices are those of the first shop, they go up with the waves.`,
      abilities: 'Without items, in the first wave. Explosions do half the damage at their edge. Prices are those of the first shop, they go up with the waves.',
      items: 'Whoever buys something several times gets the values several times. Prices are those of the first shop, they go up with the waves.',
      enemies: 'Values of the first wave. Health and damage grow with every wave.',
    },
    tier: 'Tier',
    plain: 'All values normal',
    all: 'everything',
    ofYours: (share: string) => `${share} of yours`,
    values: {
      dps: 'Damage/s', dpsReloading: 'with reloading', rate: 'Attacks/s', supply: 'Ammunition', range: 'Range', spread: 'Spread', arc: 'Swing angle', blast: 'Blast radius', move: 'Speed while attacking',
      duration: 'Lasts', radius: 'Radius', stun: 'Stuns for', distance: 'Distance', invulnerable: 'Invulnerable', throwing: 'Throwing distance',
      health: 'Health', coins: 'Coins', knocked: 'Knockback taken', from: 'From wave', waves: 'Waves',
    },
  },

  lab: {
    player: 'Player',
    character: 'Character',
    weapon: (n: number) => `Weapon ${n}`,
    ability: (n: number) => `Ability ${n}`,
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
