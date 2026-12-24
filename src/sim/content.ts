/** Alle Spielinhalte und Balancing-Werte an einer Stelle: Waffen, Fähigkeiten, Items, Zombies, Wellen. */

export interface Stats {
  maxHp: number;
  /** Lebenspunkte pro Sekunde */
  regen: number;
  armor: number;
  speed: number;
  /** Prozentwerte, 10 = +10 % */
  damage: number;
  ranged: number;
  melee: number;
  attackSpeed: number;
  crit: number;
  cooldown: number;
  lifesteal: number;
  pickup: number;
  greed: number;
  luck: number;
  knock: number;
  pierce: number;
}

export const BASE_STATS: Stats = {
  maxHp: 100, regen: 0, armor: 0, speed: 0, damage: 0, ranged: 0, melee: 0, attackSpeed: 0,
  crit: 5, cooldown: 0, lifesteal: 0, pickup: 0, greed: 0, luck: 0, knock: 0, pierce: 0,
};

export const STAT_LABEL: Record<keyof Stats, string> = {
  maxHp: 'Max. Leben', regen: 'Regeneration', armor: 'Rüstung', speed: 'Tempo', damage: 'Schaden',
  ranged: 'Fernkampf', melee: 'Nahkampf', attackSpeed: 'Angriffstempo', crit: 'Krit. Chance',
  cooldown: 'Abklingzeit', lifesteal: 'Lebensraub', pickup: 'Sammelradius', greed: 'Beute', luck: 'Glück',
  knock: 'Rückstoß', pierce: 'Durchschlag',
};
export const STAT_PERCENT = new Set<keyof Stats>([
  'speed', 'damage', 'ranged', 'melee', 'attackSpeed', 'crit', 'cooldown', 'lifesteal', 'pickup', 'greed', 'knock',
]);

export type Rarity = 0 | 1 | 2 | 3;
export const RARITY_LABEL = ['Gewöhnlich', 'Selten', 'Episch', 'Legendär'] as const;

export interface WeaponDef {
  name: string;
  kind: 'ranged' | 'melee';
  desc: string;
  rarity: Rarity;
  price: number;
  damage: number;
  /** Sekunden zwischen zwei Angriffen */
  cooldown: number;
  knock: number;
  /** Tempo-Faktor, solange die Waffe benutzt wird */
  move: number;
  // Fernkampf
  pellets?: number;
  spread?: number;
  speed?: number;
  life?: number;
  pierce?: number;
  blast?: number;
  flame?: boolean;
  // Nahkampf
  range?: number;
  arc?: number;
}

export const WEAPONS = {
  pistol: { name: 'Pistole', kind: 'ranged', desc: 'Zuverlässig und präzise.', rarity: 0, price: 14, damage: 11, cooldown: 0.25, knock: 70, move: 0.95, pellets: 1, spread: 0.03, speed: 900, life: 0.75, pierce: 0 },
  smg: { name: 'Maschinenpistole', kind: 'ranged', desc: 'Schnell, aber streut.', rarity: 0, price: 24, damage: 6, cooldown: 0.085, knock: 35, move: 0.88, pellets: 1, spread: 0.13, speed: 880, life: 0.6, pierce: 0 },
  shotgun: { name: 'Schrotflinte', kind: 'ranged', desc: 'Räumt vor dir auf. Nah am stärksten.', rarity: 1, price: 34, damage: 9, cooldown: 0.72, knock: 190, move: 0.85, pellets: 8, spread: 0.3, speed: 820, life: 0.38, pierce: 0 },
  rifle: { name: 'Jagdgewehr', kind: 'ranged', desc: 'Durchschlägt ganze Reihen.', rarity: 1, price: 38, damage: 42, cooldown: 0.6, knock: 160, move: 0.85, pellets: 1, spread: 0.01, speed: 1250, life: 0.85, pierce: 4 },
  flamer: { name: 'Flammenwerfer', kind: 'ranged', desc: 'Kurze Reichweite, trifft alles.', rarity: 2, price: 58, damage: 4.2, cooldown: 0.045, knock: 12, move: 0.75, pellets: 1, spread: 0.24, speed: 430, life: 0.45, pierce: 99, flame: true },
  launcher: { name: 'Granatwerfer', kind: 'ranged', desc: 'Explodiert beim Aufprall.', rarity: 2, price: 64, damage: 46, cooldown: 0.9, knock: 300, move: 0.8, pellets: 1, spread: 0.03, speed: 560, life: 0.85, pierce: 0, blast: 92 },
  minigun: { name: 'Minigun', kind: 'ranged', desc: 'Bleiregen. Macht dich langsam.', rarity: 3, price: 98, damage: 9, cooldown: 0.045, knock: 45, move: 0.55, pellets: 1, spread: 0.15, speed: 980, life: 0.7, pierce: 1 },

  bat: { name: 'Baseballschläger', kind: 'melee', desc: 'Schleudert Zombies weg.', rarity: 0, price: 12, damage: 22, cooldown: 0.42, knock: 420, move: 1, range: 64, arc: 1.9 },
  machete: { name: 'Machete', kind: 'melee', desc: 'Schnelle, kurze Hiebe.', rarity: 0, price: 22, damage: 19, cooldown: 0.23, knock: 90, move: 1.04, range: 60, arc: 1.6 },
  sledge: { name: 'Vorschlaghammer', kind: 'melee', desc: 'Langsam, trifft weit und hart.', rarity: 1, price: 40, damage: 85, cooldown: 0.9, knock: 620, move: 0.88, range: 84, arc: 2.7 },
  chainsaw: { name: 'Kettensäge', kind: 'melee', desc: 'Dauerschaden direkt vor dir.', rarity: 2, price: 60, damage: 9, cooldown: 0.07, knock: 30, move: 0.9, range: 66, arc: 1.0 },
  katana: { name: 'Katana', kind: 'melee', desc: 'Weiter Schnitt, hoher Schaden.', rarity: 3, price: 92, damage: 62, cooldown: 0.34, knock: 120, move: 1.08, range: 92, arc: 2.5 },
} as const satisfies Record<string, WeaponDef>;
export type WeaponId = keyof typeof WEAPONS;
export const weapon = (id: WeaponId): WeaponDef => WEAPONS[id];
export const MAX_WEAPON_TIER = 4;
export const weaponTierFactor = (tier: number) => 1 + 0.35 * (tier - 1);

export interface AbilityDef {
  name: string;
  desc: string;
  rarity: Rarity;
  price: number;
  cooldown: number;
  icon: string;
}
export const ABILITIES = {
  dash: { name: 'Sprint', desc: 'Blitzschneller Satz nach vorn, dabei unverwundbar.', rarity: 0, price: 22, cooldown: 2.6, icon: '💨' },
  grenade: { name: 'Granate', desc: 'Wirft eine Granate in Blickrichtung.', rarity: 0, price: 24, cooldown: 7, icon: '💣' },
  shockwave: { name: 'Schockwelle', desc: 'Stößt alles um dich weg und betäubt kurz.', rarity: 1, price: 36, cooldown: 9, icon: '🌀' },
  mine: { name: 'Sprengfass', desc: 'Stellt ein Fass ab. Schieß drauf.', rarity: 1, price: 32, cooldown: 8, icon: '🛢️' },
  rage: { name: 'Adrenalin', desc: '5 Sekunden schneller laufen und angreifen.', rarity: 2, price: 52, cooldown: 16, icon: '🔥' },
  turret: { name: 'Geschütz', desc: 'Stellt für 12 Sekunden ein Geschütz auf.', rarity: 2, price: 58, cooldown: 20, icon: '🛠️' },
} as const satisfies Record<string, AbilityDef>;
export type AbilityId = keyof typeof ABILITIES;
export const MAX_ABILITY_TIER = 3;
export const abilityPower = (tier: number) => 1 + 0.45 * (tier - 1);
export const abilityCooldown = (id: AbilityId, tier: number, cdr: number) =>
  ABILITIES[id].cooldown * (1 - 0.15 * (tier - 1)) * (100 / (100 + Math.max(-50, cdr)));

export interface ItemDef {
  name: string;
  icon: string;
  rarity: Rarity;
  price: number;
  mods: Partial<Stats>;
}
export const ITEMS = {
  steak: { name: 'Altes Steak', icon: '🥩', rarity: 0, price: 14, mods: { maxHp: 12 } },
  boots: { name: 'Laufschuhe', icon: '👟', rarity: 0, price: 14, mods: { speed: 5 } },
  scope: { name: 'Zielfernrohr', icon: '🔭', rarity: 0, price: 16, mods: { ranged: 12 } },
  gloves: { name: 'Boxhandschuhe', icon: '🥊', rarity: 0, price: 16, mods: { melee: 14 } },
  coffee: { name: 'Kalter Kaffee', icon: '☕', rarity: 0, price: 17, mods: { attackSpeed: 9, regen: -0.1 } },
  magnet: { name: 'Magnet', icon: '🧲', rarity: 0, price: 10, mods: { pickup: 45 } },
  plate: { name: 'Blechplatte', icon: '🛡️', rarity: 0, price: 16, mods: { armor: 2, speed: -2 } },
  plaster: { name: 'Pflasterbox', icon: '🩹', rarity: 0, price: 18, mods: { regen: 0.4 } },
  clover: { name: 'Kleeblatt', icon: '🍀', rarity: 0, price: 14, mods: { luck: 14 } },
  dice: { name: 'Gezinkte Würfel', icon: '🎲', rarity: 1, price: 26, mods: { crit: 8 } },
  watch: { name: 'Taschenuhr', icon: '⏱️', rarity: 1, price: 28, mods: { cooldown: 18 } },
  leech: { name: 'Blutegel', icon: '🪱', rarity: 1, price: 32, mods: { lifesteal: 2 } },
  piggy: { name: 'Sparschwein', icon: '🐷', rarity: 1, price: 28, mods: { greed: 18 } },
  gunpowder: { name: 'Schwarzpulver', icon: '🧨', rarity: 1, price: 32, mods: { damage: 13 } },
  spring: { name: 'Stahlfeder', icon: '🌀', rarity: 1, price: 20, mods: { knock: 40, melee: 8 } },
  vest: { name: 'Schutzweste', icon: '🦺', rarity: 1, price: 34, mods: { armor: 4, maxHp: 10 } },
  apbullets: { name: 'Stahlkern', icon: '🔩', rarity: 2, price: 52, mods: { pierce: 1, ranged: 10 } },
  energy: { name: 'Energydrink', icon: '⚡', rarity: 2, price: 50, mods: { attackSpeed: 18, speed: 6, maxHp: -8 } },
  heart: { name: 'Zweites Herz', icon: '❤️', rarity: 2, price: 54, mods: { maxHp: 35, regen: 0.4 } },
  berserk: { name: 'Berserkermaske', icon: '👹', rarity: 2, price: 54, mods: { melee: 45, lifesteal: 2, ranged: -20 } },
  sniper: { name: 'Scharfschützen-Diplom', icon: '🎯', rarity: 2, price: 54, mods: { ranged: 40, crit: 6, melee: -20 } },
  glass: { name: 'Glaskanone', icon: '🔮', rarity: 3, price: 78, mods: { damage: 50, maxHp: -30 } },
  exo: { name: 'Exoskelett', icon: '🦾', rarity: 3, price: 92, mods: { armor: 8, speed: 10, damage: 15 } },
  brain: { name: 'Gehirn im Glas', icon: '🧠', rarity: 3, price: 86, mods: { cooldown: 60, luck: 20, attackSpeed: 12 } },
} as const satisfies Record<string, ItemDef>;
export type ItemId = keyof typeof ITEMS;

// ── Zombies ────────────────────────────────────────────────────────
export const Z_WALKER = 0, Z_RUNNER = 1, Z_SPITTER = 2, Z_BLOATER = 3, Z_BRUTE = 4, Z_BOSS = 5;
export interface ZombieDef {
  name: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  coins: number;
  /** Anteil des Rückstoßes, der ankommt */
  push: number;
  /** Ab welcher Welle, mit welchem Gewicht */
  from: number;
  weight: number;
}
export const ZOMBIES: readonly ZombieDef[] = [
  { name: 'Schlurfer', hp: 22, speed: 74, damage: 8, radius: 14, coins: 1, push: 1, from: 1, weight: 10 },
  { name: 'Renner', hp: 15, speed: 158, damage: 6, radius: 12, coins: 1, push: 1.1, from: 2, weight: 3.5 },
  { name: 'Spucker', hp: 26, speed: 72, damage: 9, radius: 14, coins: 2, push: 1, from: 4, weight: 1.6 },
  { name: 'Platzer', hp: 48, speed: 60, damage: 10, radius: 19, coins: 2, push: 0.7, from: 3, weight: 1.3 },
  { name: 'Brocken', hp: 190, speed: 56, damage: 20, radius: 25, coins: 6, push: 0.25, from: 6, weight: 0.7 },
  { name: 'Der Kasten', hp: 1500, speed: 66, damage: 28, radius: 44, coins: 45, push: 0.04, from: 99, weight: 0 },
];

export const waveCount = (w: number, players: number) =>
  Math.round((14 + 6 * w + 1.15 * w * w) * (1 + 0.6 * (players - 1)));
export const waveSpawnSeconds = (w: number) => Math.min(55, 16 + 2 * w);
export const zombieHpScale = (w: number) => 1 + 0.09 * (w - 1) + 0.011 * (w - 1) ** 2;
export const zombieDamageScale = (w: number) => 1 + 0.05 * (w - 1);
export const isBossWave = (w: number) => w % 5 === 0;
export const waveBonus = (w: number) => 10 + 3 * w;
export const priceScale = (w: number) => 1 + 0.075 * (w - 1);
