import { Bots, type BotSkill } from '../../src/sim/bot';
import { Sim } from '../../src/sim/sim';

/** A bot plays alone until it dies or gets to this wave. Returns the wave. */
export function play(skill: BotSkill, seed: number, cap: number): number {
  const s = new Sim(seed, 1), bots = new Bots(seed);
  s.players[0]!.cpu = skill;
  for (let t = 0; t < 200_000 && s.phase !== 'over' && s.wave < cap; t++) {
    s.events = [];
    if (s.phase === 'shop') bots.shop(s);
    else s.step(bots.drive(s, [{ mx: 0, my: 0, buttons: 0 }]));
  }
  return s.wave;
}
