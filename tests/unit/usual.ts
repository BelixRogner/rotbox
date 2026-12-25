import { isOdd } from '../../src/sim/omens';
import type { Offer, Player } from '../../src/sim/sim';

const odd = (o: Offer) => o.kind === 'item' && isOdd(o.id);
/** The offers of the shop without the one that changes the waves, which only comes now and then */
export const usual = (p: Pick<Player, 'offers'>): Offer[] => p.offers.filter((o) => !odd(o));
export const extra = (p: Pick<Player, 'offers'>): Offer[] => p.offers.filter(odd);
