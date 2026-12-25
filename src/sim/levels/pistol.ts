/** Pistol: Last Word, Tapper, The Judge. See docs/levels.md. */
import type { WeaponId } from '../content';
import { SOURCES } from '../tally';
import { mark, show, splash, unmark } from './toolbox';
import type { Strike, WeaponLevels } from './types';

/** Strike.mode: an ordinary shot, or the last round of the magazine */
export const LAST = 1;
/** Kinds of its form events */
export const PISTOL = { crack: 1, pass: 2 } as const;

/** What the last round does: factors on the damage and the knock, and how many it goes through */
const WORD = { damage: 3.5, knock: 4, pierce: 3, duel: 2 };
/** The third hit on the same zombie, no longer than this apart: extra damage for it, and for everybody around */
const TAP = { hits: 3, seconds: 2.5, extra: 0.6, around: 0.5, r: 60 };
/** The Judge moves on to the next one this far away, so many times, and with the last round */
const JUDGE = { damage: 2.6, range: 220, passes: 1, last: 3 };

const word = (damage: number) => (s: Strike) => {
  if (s.mode !== LAST) return;
  s.boost *= s.sim.arena ? Math.min(damage, WORD.duel) : damage;
  s.def.knock *= WORD.knock;
  s.def.pierce! += WORD.pierce;
};

export const weapons: Partial<Record<WeaponId, WeaponLevels>> = {
  pistol: {
    levels: [
      {},
      {
        stats: { range: 380 }, power: 1.1,
        // Whoever never has to reload has a last round as well, after as many shots
        attack(s) {
          const { p, slot, def } = s;
          if (!s.left) p.beat[slot] = (p.beat[slot] + 1) % def.capacity!;
          if (s.left ? s.left === 1 : p.beat[slot] === 0) s.mode = LAST;
        },
        shape: word(WORD.damage),
      },
      {
        stats: { range: 420 }, power: 1.17,
        hit(sim, b, z, dead) {
          if (dead || mark(sim, z, sim.bowner[b]!, 'pistol', TAP.seconds) < TAP.hits) return false;
          const x = sim.zx[z]!, y = sim.zy[z]!, by = sim.bowner[b]!, dmg = sim.bdmg[b]! * TAP.extra;
          unmark(sim, z);
          show(sim, 'pistol', 3, PISTOL.crack, { x, y, player: by });
          sim.hurtZombie(z, dmg, 1, 0, by, false, false, sim.bsource[b]!);
          splash(sim, { of: 'pistol', by, x, y, r: TAP.r, dmg: dmg * TAP.around, skip: sim.zid[z], duel: 0 });
          return false;
        },
      },
      {
        stats: { range: 460, capacity: 6, cooldown: 0.52, reload: 1.6, knock: 220, recoil: 150, speed: 1050 }, power: 2.6,
        shape: word(JUDGE.damage),
        // Whoever dies to it passes the bullet on
        hit(sim, b, z, dead) {
          const most = sim.bmode[b] === LAST ? JUDGE.last : JUDGE.passes;
          if (!dead || sim.arena || sim.bcount[b]! >= most || !sim.ricochet(b, sim.bx[b]!, sim.by[b]!, JUDGE.range)) return false;
          sim.bcount[b]!++;
          show(sim, 'pistol', 4, PISTOL.pass, { x: sim.zx[z]!, y: sim.zy[z]!, a: Math.atan2(sim.bvy[b]!, sim.bvx[b]!), n: sim.bcount[b]!, player: sim.bowner[b]! });
          return true;
        },
      },
    ],
    // Clients cannot know who dies, so the way after a kill is a bullet of its own there
    replay(sim, e) {
      if (e.kind === PISTOL.pass) sim.spawnBullet(e.x, e.y, e.a, 1050, 0.2, 0, 0, 0, 0, Math.max(0, e.player), false, false, SOURCES.indexOf('pistol'), 4, LAST);
    },
  },
};
