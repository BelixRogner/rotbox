import { describe, expect, it } from 'vitest';
import { Bots, type BotSkill } from '../../src/sim/bot';
import { BOT_SKILLS } from '../../src/sim/content';
import { addOpponent, openLab, setFrozen } from '../../src/sim/lab';
import { loadSim, saveSim } from '../../src/sim/save';
import { Sim, TICK, angleDiff, type PlayerInput } from '../../src/sim/sim';

const idle: PlayerInput = { mx: 0, my: 0, buttons: 0 };
const SKILLS = Object.keys(BOT_SKILLS) as BotSkill[];

function advance(s: Sim, bots: Bots, ticks: number): void {
  for (let t = 0; t < ticks && s.phase !== 'over'; t++) {
    s.events = [];
    if (s.phase === 'shop') bots.shop(s);
    else s.step(bots.drive(s, s.players.map(() => idle)));
  }
}
function game(seed: number, skills: BotSkill[], friendlyFire = false): Sim {
  const s = new Sim(seed, skills.length, { friendlyFire });
  s.players.forEach((p, i) => { p.cpu = skills[i]!; });
  return s;
}

describe('Computer players', () => {
  it('play the same for the same seed', () => {
    const play = () => {
      const s = game(11, ['easy', 'normal', 'hard'], true);
      advance(s, new Bots(11), 4000);
      return saveSim(s);
    };
    expect(JSON.stringify(play())).toBe(JSON.stringify(play()));
  });

  it('do not use the random numbers of the run to think', () => {
    const s = game(3, ['easy', 'hard']), bots = new Bots(3);
    advance(s, bots, 300);
    const before = s.rng.state;
    for (let t = 0; t < 100; t++) bots.drive(s, []);
    expect(s.rng.state).toBe(before);
  });

  it('turn no faster than their skill allows', () => {
    for (const skill of SKILLS) {
      const s = game(5, [skill]), bots = new Bots(5);
      s.god = true;
      let face = s.players[0]!.face;
      for (let t = 0; t < 1500 && s.phase === 'wave'; t++) {
        advance(s, bots, 1);
        expect(Math.abs(angleDiff(s.players[0]!.face, face))).toBeLessThanOrEqual(BOT_SKILLS[skill].turn * TICK + 1e-6);
        face = s.players[0]!.face;
      }
    }
  });

  it('buy and get ready in the shop', () => {
    const s = game(9, ['easy', 'normal', 'hard']), bots = new Bots(9);
    (s as unknown as { openShop(): void }).openShop();
    for (const p of s.players) p.money = 200;
    bots.shop(s);
    expect([s.phase, s.wave]).toEqual(['wave', 2]);
    for (const p of s.players) expect(p.money, p.cpu!).toBeLessThan(200);
  });

  it('hold their fire while a friend is in the way', () => {
    const shots = (friendlyFire: boolean) => {
      const s = game(1, ['hard', 'hard'], friendlyFire), bots = new Bots(1);
      s.map.solid.fill(0);
      s.barrels = [];
      s.toSpawn = 0;
      s.spawnZombie(4, 1300, 800, 0);
      s.zstun[0] = 1e9;
      const [a, b] = s.players as [Sim['players'][0], Sim['players'][0]];
      let n = 0;
      for (let t = 0; t < 90; t++) {
        Object.assign(a, { x: 1000, y: 800 });
        Object.assign(b, { x: 1100, y: 800 });
        s.events = [];
        s.step([bots.drive(s, [])[0]!, idle]);
        n += s.events.filter((e) => e.t === 'shot' && e.player === 0).length;
      }
      return n;
    };
    expect(shots(false)).toBeGreaterThan(0);
    expect(shots(true)).toBe(0);
  });

  it('are kept in saved runs, old saves load without them', () => {
    const s = game(2, ['hard', 'easy'], true);
    s.players[0]!.cpu = null;
    const data = JSON.parse(JSON.stringify(saveSim(s)));
    const back = loadSim(data)!;
    expect([back.friendlyFire, back.players.map((p) => p.cpu)]).toEqual([true, [null, 'easy']]);
    delete data.friendlyFire;
    for (const p of data.players) { delete p.cpu; delete p.team; }
    const old = loadSim(data)!;
    expect([old.friendlyFire, old.players.map((p) => [p.cpu, p.team])]).toEqual([false, [[null, 0], [null, 0]]]);
    data.players[1].cpu = 'godlike';
    expect(loadSim(data)).toBeNull();
  });

  it('as opponents hunt the player, and stand still when frozen', () => {
    const s = new Sim(1, 1);
    openLab(s);
    const bots = new Bots(1), foe = addOpponent(s, 'hard')!, me = s.players[0]!;
    setFrozen(s, true);
    const x = foe.x;
    advance(s, bots, 60);
    expect(foe.x).toBe(x);
    setFrozen(s, false);
    advance(s, bots, 600);
    expect(s.lab!.duel[1] > 0 || me.hp < me.stats.maxHp).toBe(true);
  });

  it('get further the more skilled they are', () => {
    // Capped, so that this stays quick: the boss of wave 5 and what follows tell them apart
    const CAP = 8, SEEDS = 20;
    const average = (skill: BotSkill) => {
      let sum = 0;
      for (let seed = 1; seed <= SEEDS; seed++) {
        const s = game(seed, [skill]), bots = new Bots(seed);
        for (let t = 0; t < 60000 && s.phase !== 'over' && s.wave < CAP; t++) advance(s, bots, 1);
        sum += s.wave;
      }
      return sum / SEEDS;
    };
    const [easy, normal, hard] = SKILLS.map(average) as [number, number, number];
    expect(normal).toBeGreaterThan(easy + 1);
    expect(hard).toBeGreaterThan(normal + 0.3);
  }, 240_000);
});
