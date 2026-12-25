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
  sword: { name: 'Longsword', desc: 'A wide, strong cut.' },
  buckler: { name: 'Buckler', desc: 'A small shield. Hold the button to block from the front.' },
  kite: { name: 'Kite Shield', desc: 'Blocks more, but it is heavier.' },
  tower: { name: 'Tower Shield', desc: 'A wall you carry with you.' },
  shuriken: { name: 'Shuriken', desc: 'Quick throwing stars that bounce to a second zombie.' },
  kunai: { name: 'Kunai', desc: 'Three blades at once.' },
  axe: { name: 'Throwing Axe', desc: 'One heavy hit that throws them back.' },
  fuma: { name: 'Giant Shuriken', desc: 'Cuts through everything and comes back.' },
  hammer: { name: 'Claw Hammer', desc: 'For nails and for heads.' },
  wand: { name: 'Bone Wand', desc: 'Shoots small bolts of soul fire.' },
  skullstaff: { name: 'Skull Staff', desc: 'A heavy bolt that goes through several enemies.' },
  soulstorm: { name: 'Soul Storm', desc: 'Releases several souls that hunt down enemies.' },
  bow: { name: 'Bow', desc: 'Quiet and precise.' },
  crossbow: { name: 'Crossbow', desc: 'Slow, but it goes through whole rows.' },
  torch: { name: 'Torch', desc: 'Hits and sets on fire.' },
  flaregun: { name: 'Flare Gun', desc: 'Sets its target and the ground on fire.' },
    sprayer: { name: 'Fire Sprayer', desc: 'A small flamethrower. Everything it licks keeps burning.' },
    molotov: { name: 'Molotov', desc: 'A bottle in an arc that leaves a burning puddle.' },
    dragon: { name: 'Dragon Cannon', desc: 'Balls of fire that fly through everything and leave napalm.' },
  claws: { name: 'Claws', desc: 'Very fast, very close.' },
    scythe: { name: 'Scythe', desc: 'A wide sweep that drags enemies towards you.' },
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
  storm: { name: 'Bullet Storm', desc: 'Stand firm and fire all around for a few seconds, without using ammunition. Half damage meanwhile, and both weapons come out full.' },
  turret: { name: 'Turret', desc: 'Sets up a turret that stays until it is destroyed. You can have two.' },
  bash: { name: 'Shield Bash', desc: 'Rush forward behind your shield and stun whoever is in the way.' },
  wall: { name: 'Wall', desc: 'Build a tough wall in front of you. It can be shot down, also by you.' },
  wraith: { name: 'Wraith Walk', desc: 'Become a ghost: faster and untouchable, heals your skeletons. Press again to end it.' },
  leap: { name: 'Leap', desc: 'Jump away and leave caltrops behind.' },
  firedash: { name: 'Fire Dash', desc: 'A dash that leaves a trail of fire.' },
  bats: { name: 'Bat Form', desc: 'Scatter into bats and fly over everything. Press again to land.' },
  taunt: { name: 'Challenge', desc: 'Everybody comes for you, and you can take more for a while.' },
  clone: { name: 'Shadow Clone', desc: 'A copy of you draws the zombies, then bursts and stuns. Press again to swap places once.' },
  trap: { name: 'Spike Trap', desc: 'Spikes on the ground hurt and slow down whoever walks over them.' },
  raise: { name: 'Raise Dead', desc: 'One skeleton per soul rises and fights for you. Tier III adds a bone colossus.' },
  sic: { name: 'Fetch!', desc: 'Send the dog at whoever you are aiming at.' },
  inferno: { name: 'Inferno', desc: 'A ring of fire that spreads outwards from you.' },
  bloodnova: { name: 'Blood Nova', desc: 'Costs 15% of your health, then drains everybody close by and heals you for each.' },
};

const characters: Record<CharacterId, Profile> = {
  survivor: { name: 'All-Rounder', desc: 'A bit of everything.', plus: ['Gun and bat', 'Gets more coins'], minus: ['No special strength'] },
  acrobat: { name: 'Acrobat', desc: 'Never stands still.', plus: ['Very fast', 'Dodges some hits'], minus: ['Little health', 'Less knockback'] },
  tank: { name: 'Bulldozer', desc: 'Walks right into the crowd.', plus: ['Lots of health and armor', 'Whoever bites gets hurt'], minus: ['Slow', 'No guns'] },
  gunner: { name: 'Gunner', desc: 'Why get close?', plus: ['Fires two guns at once', 'Dive roll reloads them'], minus: ['Only guns', 'Less health'] },
  engineer: { name: 'Tinkerer', desc: 'Lets the machines do the work.', plus: ['Teleporter and turret', 'Kills recharge abilities'], minus: ['Attacks slower', 'Weak in melee'] },
  ninja: { name: 'Ninja', desc: 'Now you see me.', plus: ['Fast, strong in melee', 'Strikes hard after vanishing'], minus: ['Little health', 'Only blades and throwing weapons'] },
  knight: { name: 'Knight', desc: 'Sword and shield, nothing else.', plus: ['Shield blocks from the front', 'Tough'], minus: ['Only blades and shields', 'Slow'] },
  builder: { name: 'Builder', desc: 'Builds his way out.', plus: ['Tough walls', 'Spike traps'], minus: ['Only hammers and guns', 'Weaker with guns'] },
  necromancer: { name: 'Necromancer', desc: 'The dead work for them.', plus: ['Skeletons fight along', 'Kills give souls'], minus: ['Little health', 'Only magic and blades'] },
  hunter: { name: 'Hunter', desc: 'Never alone.', plus: ['A dog that fights along', 'Strong shots from afar'], minus: ['Slow shots', 'No firearms'] },
  pyro: { name: 'Pyromaniac', desc: 'Everything burns.', plus: ['Fire spreads from zombie to zombie', 'Fire cannot hurt them'], minus: ['Only fire and throwing weapons', 'Short range'] },
  vampire: { name: 'Vampire', desc: 'Lives off others.', plus: ['Heals by hurting and killing', 'The less health, the stronger'], minus: ['Loses health during a wave', 'First aid kits hardly work'] },
};

const passives: Record<PassiveId, Described> = {
  haggler: { name: 'Haggler', desc: 'You get 12% more coins.' },
  nimble: { name: 'Nimble', desc: 'You avoid 15% of all hits.' },
  spikes: { name: 'Spikes', desc: 'Whoever hurts you gets hurt, and everybody next to them.' },
  overcharge: { name: 'Overcharge', desc: 'Every kill recharges your abilities a little, the turret counts.' },
  ambusher: { name: 'Ambush', desc: 'Double damage after showing up again. Blades hit much harder from behind.' },
  bulwark: { name: 'Bulwark', desc: 'You wear plate armor.' },
  akimbo: { name: 'Akimbo', desc: 'One button per gun, hold both to fire both: that slows you more and spreads more. Each reloads on its own, the dive roll loads both. Some kills bring back ammunition.' },
  mason: { name: 'Mason', desc: 'Your structures repair themselves while you stand close.' },
  souls: { name: 'Souls', desc: 'Every kill near you gives a soul, up to 6. Each soul raises a skeleton.' },
  companion: { name: 'Companion', desc: 'A dog follows you and fights for you.' },
  fireproof: { name: 'Fireproof', desc: 'Explosions and fire do not hurt you, barrels and bloaters only a little. 30% more damage to burning zombies.' },
  thirst: { name: 'Thirst', desc: 'Your health drains in a wave. Hurting and killing up close heals you. The less health, the faster and stronger you are.' },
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

const some = (n: string, one: string, many: string) => `${n} ${n === '1' ? one : many}`;
/** What the value of a stat does. n: how much, up: more instead of less */
const effects = {
  maxHp: (bites: string) => `In the next wave, a walker has to bite you ${bites} times to bring you down.`,
  regen: (n: string, up: boolean) => (up ? `You heal ${n} health per minute.` : `You lose ${n} health per minute. It cannot kill you.`),
  armor: (n: string, up: boolean) => `Hits do ${n} ${up ? 'less' : 'more'} damage to you.`,
  speed: (n: string, up: boolean) => `You walk ${n} ${up ? 'faster' : 'slower'}.`,
  damage: (n: string, up: boolean) => `Your weapons and abilities do ${n} ${up ? 'more' : 'less'} damage.`,
  ranged: (n: string, up: boolean) => `Guns and your turret do ${n} ${up ? 'more' : 'less'} damage.`,
  melee: (n: string, up: boolean) => `Melee weapons, throwing knives and the ram do ${n} ${up ? 'more' : 'less'} damage.`,
  attackSpeed: (n: string, up: boolean) => `Your weapons attack ${n} ${up ? 'faster' : 'slower'}.`,
  crit: (n: string) => `${n} of the hits with your weapons do double damage.`,
  cooldown: (utility: string, special: string) => `Ready again: ${utility}, ${special}.`,
  lifesteal: (n: string) => `You heal ${n} health for every 100 damage you do.`,
  pickup: (n: string, up: boolean) => `Coins come to you from ${n} ${up ? 'further away' : 'closer'}.`,
  greed: (n: string, up: boolean) => `You get ${n} ${up ? 'more' : 'fewer'} coins.`,
  luck: (rare: string, epic: string, legendary: string) => `Offers right now: ${rare} rare, ${epic} epic, ${legendary} legendary.`,
  knock: (n: string, up: boolean) => `Your weapons push zombies back ${n} ${up ? 'harder' : 'less'}.`,
  pierce: (n: string) => `Bullets fly on through ${some(n, 'more zombie', 'more zombies')}. Flames and launched grenades do not.`,
  endless: () => 'Your guns never run empty.',
  dodge: (n: string) => `You avoid ${n} of all hits.`,
  thorns: (n: string) => `In the next wave, everybody close by takes ${n} damage whenever a zombie hurts you.`,
  ambush: (n: string, seconds: string) => `For ${seconds} s after your utility, you do ${n} more damage.`,
  recharge: (n: string) => `Every kill takes ${n} off the full cooldown of both abilities.`,
  refund: (n: string, share: string) => `${n} of your kills put ${share} of a full load back into the gun in your hands.`,
  secondWind: (n: string, health: string) => `Per wave, you survive ${some(n, 'deadly hit', 'deadly hits')} and go on with ${health} health.`,
};

export const en = {
  locale: 'en-US',
  languageName: 'English',
  weapons, abilities, characters, passives, items, stats, effects, feeds,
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
    useless: 'No use to you',
    fullHealth: 'Health is full',
    shield: 'Shield',
    replaces: (what: string) => `replaces ${what}`,
    medkit: { name: 'First Aid Kit', tag: 'Health', desc: 'Restores 35% of your health.' },
    medkitWeak: (percent: number) => `Dead blood does little for you: restores only ${percent}% of your health.`,
    melee: 'Melee', ranged: 'Ranged', ability: 'Ability',
    upgrade: 'Upgrade.',
    weaponStats: (damage: string, rate: string) => `${damage} damage, ${rate}/s`,
    cooldown: (s: number) => `${s} s cooldown`,
    reloadTime: (s: string) => `${s} s reload`,
    perRound: (s: string) => `${s} s each`,
    team: 'Team',
    pages: { offers: 'Offers', stats: 'My stats', round: 'Last round' },
    dps: 'Damage per second',
    cooldownName: 'Cooldown',
    seconds: (s: string) => `${s} s`,
    attack: (damage: string, rate: string, dps: string) => `${damage} damage, ${rate}/s, that is ${dps} per second.`,
    items: 'Your items',
    none: 'Nothing yet:',
  },

  /** Statistics of a wave or of the whole run */
  tally: {
    wave: (n: number) => `Wave ${n}`,
    run: 'Whole run',
    damage: 'Damage', kills: 'Kills', dps: 'per second',
    sources: { thorns: 'Thorns', barrel: 'Red barrels', bloater: 'Burst bloaters' },
    killed: (n: string) => some(n, 'kill', 'kills'),
    shots: (n: string) => some(n, 'shot', 'shots'),
    swings: (n: string) => some(n, 'swing', 'swings'),
    used: (n: string) => `used ${n}×`,
    hitRate: (n: string) => `${n} hit`,
    nothing: 'No damage done.',
    taken: 'Damage taken', takenValue: (damage: string, hits: string) => `${damage} (${some(hits, 'hit', 'hits')})`,
    dodged: 'Hits avoided',
    lifesteal: 'Healed by lifesteal', regen: 'Healed by regeneration', medkit: 'Healed by first aid',
    crits: 'Critical hits', biggest: 'Biggest hit', coins: 'Coins earned',
    alive: 'Time alive', aliveValue: (alive: string, all: string) => `${alive} of ${all}`,
    downs: 'Times down',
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
