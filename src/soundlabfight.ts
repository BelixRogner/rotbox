/** The fight of the sound lab: real, played by the computer, and the same every time, so that two mixes can be compared. No DOM in here. */
import { Bots } from './sim/bot';
import type { CharacterId, WeaponId } from './sim/content';
import { giveWeapon } from './sim/lab';
import { Sim, TICK, type GameEvent } from './sim/sim';

export type FightId = 'wave' | 'boss';
export const FIGHTS: readonly FightId[] = ['wave', 'boss'];
/** Seconds until it starts over */
export const FIGHT_SECONDS = 40;
const SEED = 11;
/** A long frame is not caught up with */
const MOST = 5;
/** The wave before the one that is heard */
const BEFORE: Record<FightId, number> = { wave: 6, boss: 4 };
/** A gun, a blade and fire */
const TEAM: readonly (readonly [CharacterId, WeaponId])[] = [['survivor', 'smg'], ['knight', 'sword'], ['pyro', 'flamer']];

export class Fight {
  sim!: Sim;
  private bots!: Bots;
  private rest = 0;

  constructor(readonly id: FightId) { this.begin(); }

  private begin(): void {
    const s = this.sim = new Sim(SEED, TEAM.length, { characters: TEAM.map(([c]) => c) });
    this.bots = new Bots(SEED);
    TEAM.forEach(([, w], pid) => { s.players[pid]!.cpu = 'normal'; giveWeapon(s, pid, 0, w, 2); });
    s.events = []; // the first wave of a new game is none of this
    s.wave = BEFORE[this.id];
    s.startWave();
  }

  get seconds(): number { return this.sim.time; }
  /** The music follows it like in the game, see musicScene in main.ts */
  get intensity(): number { return Math.min(1, 0.15 + this.sim.remaining / 90); }

  /** What has happened in these seconds */
  step(dt: number): GameEvent[] {
    const all: GameEvent[] = [];
    this.rest = Math.min(this.rest + dt, TICK * MOST);
    for (; this.rest >= TICK; this.rest -= TICK) {
      // Everybody can be hurt, nobody falls
      for (const p of this.sim.players) p.hp = p.stats.maxHp;
      this.sim.step(this.bots.drive(this.sim, []));
      all.push(...this.sim.events);
      this.sim.events = [];
      if (this.sim.phase !== 'wave' || this.sim.time >= FIGHT_SECONDS) this.begin();
    }
    return all;
  }
}
