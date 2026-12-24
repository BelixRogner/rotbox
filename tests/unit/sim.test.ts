import { describe, expect, it } from 'vitest';
import { botInput, botShop } from '../../src/sim/bot';
import { ITEMS, WEAPONS, Z_WALKER, waveCount, type WeaponDef } from '../../src/sim/content';
import { COLS, GameMap, ROWS, TILE } from '../../src/sim/map';
import { Rng } from '../../src/sim/rng';
import { BTN_ABILITY1, BTN_ABILITY2, BTN_PRIMARY, BTN_SECONDARY, Sim, type PlayerInput } from '../../src/sim/sim';

const idle: PlayerInput = { mx: 0, my: 0, buttons: 0 };

/** Leere Arena ohne Nachschub, damit einzelne Regeln prüfbar sind. */
function lab(players = 1): Sim {
  const s = new Sim(1, players);
  s.map.solid.fill(0);
  s.barrels = [];
  s.toSpawn = 1e6;
  (s as unknown as { spawnStep: () => void }).spawnStep = () => {};
  s.step([idle, idle, idle, idle]); // Tasten vom Wellenstart loslassen
  s.events = [];
  return s;
}

function play(seed: number, players: number, maxTicks: number): Sim {
  const s = new Sim(seed, players);
  for (let t = 0; t < maxTicks && s.phase !== 'over'; t++) {
    s.events = [];
    if (s.phase === 'shop') s.players.forEach((p) => botShop(s, p.id));
    else s.step(s.players.map((p) => botInput(s, p.id)));
  }
  return s;
}

describe('Steuerung und Kampf', () => {
  it('schießt in Laufrichtung', () => {
    const s = lab(), p = s.players[0]!;
    s.step([{ mx: 0, my: -1, buttons: BTN_PRIMARY }]);
    expect(p.face).toBeCloseTo(-Math.PI / 2);
    expect(s.bn).toBe(1);
    expect(s.bvy[0]!).toBeLessThan(-500);
    expect(Math.abs(s.bvx[0]!)).toBeLessThan(80);
  });

  it('behält die Blickrichtung im Stand', () => {
    const s = lab(), p = s.players[0]!;
    s.step([{ mx: -1, my: 0, buttons: 0 }]);
    s.step([idle]);
    expect(Math.abs(p.face)).toBeCloseTo(Math.PI);
  });

  it('Pistole tötet einen Schlurfer und gibt Geld für alle Spieler', () => {
    const s = lab(2), p = s.players[0]!;
    s.spawnZombie(Z_WALKER, p.x + 150, p.y, 0);
    for (let i = 0; i < 200; i++) s.step([{ mx: i < 60 ? 0.3 : 1, my: 0, buttons: BTN_PRIMARY }, idle]);
    expect(p.kills).toBe(1);
    expect(s.players.map((q) => q.money)).toEqual([1, 1]);
  });

  it('Nahkampf trifft vorne, nicht hinten', () => {
    const s = lab(), p = s.players[0]!;
    s.spawnZombie(Z_WALKER, p.x + 60, p.y, 0);
    s.spawnZombie(Z_WALKER, p.x - 60, p.y, 0);
    const front = s.zhp[0]!, back = s.zhp[1]!;
    s.step([{ mx: 0.3, my: 0, buttons: 0 }]);
    s.step([{ mx: 0.3, my: 0, buttons: BTN_SECONDARY }]);
    for (let i = 0; i < 8; i++) s.step([{ mx: 0, my: 0, buttons: BTN_SECONDARY }]);
    expect(p.active).toBe(1);
    const hp = [...s.zhp.subarray(0, s.zn)];
    expect(hp).toContain(back);
    expect(hp.filter((h) => h === front).length).toBe(1);
  });

  it('Sprint macht unverwundbar und hat Abklingzeit', () => {
    const s = lab(), p = s.players[0]!, x = p.x;
    s.spawnZombie(Z_WALKER, p.x + 40, p.y, 0);
    s.step([{ mx: 1, my: 0, buttons: BTN_ABILITY1 }]);
    for (let i = 0; i < 9; i++) s.step([{ mx: 1, my: 0, buttons: 0 }]);
    expect(p.x - x).toBeGreaterThan(100);
    expect(p.hp).toBe(100);
    expect(p.abilityCd[0]).toBeGreaterThan(2);
  });

  it('Granate trifft mehrere Zombies', () => {
    const s = lab(), p = s.players[0]!;
    for (let i = 0; i < 6; i++) s.spawnZombie(Z_WALKER, p.x + 260 + (i % 3) * 30, p.y + (i > 2 ? 25 : -25), 0);
    s.step([{ mx: 0.21, my: 0, buttons: BTN_ABILITY2 }]);
    for (let i = 0; i < 60; i++) s.step([idle]);
    expect(p.kills).toBeGreaterThanOrEqual(4);
  });

  it('Zombies verletzen Spieler, danach kurz unverwundbar', () => {
    const s = lab(), p = s.players[0]!;
    for (let i = 0; i < 5; i++) s.spawnZombie(Z_WALKER, p.x + 20, p.y + i, 0);
    s.step([idle]);
    expect(p.hp).toBeLessThan(100);
    const hp = p.hp;
    for (let i = 0; i < 10; i++) s.step([idle]);
    expect(p.hp).toBe(hp);
  });
});

describe('Shop', () => {
  function shop(money: number): Sim {
    const s = lab();
    (s as unknown as { openShop: () => void }).openShop();
    s.players[0]!.money = money;
    return s;
  }

  it('bietet Verbandskasten plus vier Angebote', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = new Sim(seed, 1);
      (s as unknown as { openShop: () => void }).openShop();
      expect(s.players[0]!.offers).toHaveLength(5);
      expect(s.players[0]!.offers[0]!.kind).toBe('medkit');
    }
  });

  it('verkauft Leben und wird dabei teurer', () => {
    const s = shop(500), p = s.players[0]!;
    p.hp = 20;
    const price = p.offers[0]!.price;
    expect(s.buy(0, 0)).toBe(true);
    expect(p.hp).toBeCloseTo(55);
    expect(p.offers[0]!.price).toBeGreaterThan(price);
    p.hp = 100;
    expect(s.buy(0, 0)).toBe(false);
  });

  it('Items verändern Werte, ohne Geld geht nichts', () => {
    const s = shop(0), p = s.players[0]!;
    p.offers[1] = { kind: 'item', id: 'scope', rarity: 0, price: 10, sold: false };
    expect(s.buy(0, 1)).toBe(false);
    p.money = 10;
    expect(s.buy(0, 1)).toBe(true);
    expect(p.stats.ranged).toBe(ITEMS.scope.mods.ranged);
    expect(p.money).toBe(0);
    expect(s.buy(0, 1)).toBe(false);
  });

  it('Waffe geht in den gewählten Platz, doppelte Waffe steigt auf', () => {
    const s = shop(1000), p = s.players[0]!;
    p.offers[1] = { kind: 'weapon', id: 'shotgun', rarity: 1, price: 10, sold: false };
    p.offers[2] = { kind: 'weapon', id: 'pistol', rarity: 0, price: 10, sold: false };
    s.buy(0, 1, 1);
    s.buy(0, 2, 1);
    expect(p.weapons).toEqual([{ id: 'pistol', tier: 2 }, { id: 'shotgun', tier: 1 }]);
  });

  it('startet erst, wenn alle bereit sind', () => {
    const s = lab(2);
    (s as unknown as { openShop: () => void }).openShop();
    s.setReady(0, true);
    expect(s.phase).toBe('shop');
    s.setReady(1, true);
    expect(s.phase).toBe('wave');
    expect(s.wave).toBe(2);
  });
});

describe('Arena', () => {
  it('jede freie Kachel ist erreichbar', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const m = new GameMap(new Rng(seed));
      expect(m.props.length).toBeGreaterThan(12);
      m.updateFlow([{ x: (COLS / 2) * TILE, y: (ROWS / 2) * TILE }]);
      m.solid.forEach((solid, i) => { if (!solid) expect(m.dist[i]).toBeGreaterThanOrEqual(0); });
    }
  });
});

describe('Ganze Runs', () => {
  it('gleicher Seed ergibt exakt denselben Run', () => {
    const a = play(7, 2, 9000), b = play(7, 2, 9000);
    expect([a.tick, a.wave, a.zn, a.players[0]!.x, a.players[1]!.damage]).toEqual([b.tick, b.wave, b.zn, b.players[0]!.x, b.players[1]!.damage]);
    expect(play(8, 2, 9000).players[0]!.damage).not.toBe(a.players[0]!.damage);
  });

  it('Wellen werden größer, Waffen haben sinnvolle Werte', () => {
    for (let w = 1; w < 30; w++) expect(waveCount(w + 1, 1)).toBeGreaterThan(waveCount(w, 1));
    for (const w of Object.values(WEAPONS) as WeaponDef[]) expect((w.damage * (w.pellets ?? 1)) / w.cooldown).toBeGreaterThan(25);
  });

  it('Bot schafft mehrere Wellen, niemand verlässt die Arena', () => {
    const waves: number[] = [];
    for (let seed = 1; seed <= 6; seed++) {
      const s = play(seed, 1, 60 * 60 * 12);
      waves.push(s.wave);
      for (let i = 0; i < s.zn; i++) {
        expect(Number.isFinite(s.zx[i]!)).toBe(true);
        expect(s.zx[i]!).toBeGreaterThanOrEqual(0);
        expect(s.zx[i]!).toBeLessThanOrEqual(COLS * TILE);
      }
    }
    console.log('Bot-Wellen:', waves.join(', '));
    expect(Math.max(...waves)).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it('2.000 Zombies passen locker in einen 60-Hz-Takt', () => {
    const s = lab(4);
    s.god = true;
    for (let i = 0; i < 2000; i++) s.spawnZombie(i % 5, 60 + (i % 60) * 38, 60 + Math.floor(i / 60) * 42, 0);
    const n = 300, t0 = performance.now();
    for (let i = 0; i < n; i++) { s.events = []; s.step(s.players.map(() => idle)); }
    const ms = (performance.now() - t0) / n;
    console.log(`Simulation mit 2.000 Zombies: ${ms.toFixed(2)} ms pro Tick`);
    expect(ms).toBeLessThan(12);
  }, 30_000);
});
