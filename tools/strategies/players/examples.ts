import { BTN_PRIMARY } from '../../../src/sim/sim';
import { botShop } from '../../../src/sim/bot';
import type { Strategy } from '../types';

const strategies: Strategy[] = [
  {
    name: 'stand-and-spin',
    idea: 'Stand still, hold fire and turn in circles.',
    create: () => ({ decide: () => ({ mx: 0, my: 0, spin: 5, buttons: BTN_PRIMARY }), shop: (sim) => botShop(sim, 0) }),
  },
  {
    name: 'stand-auto-aim',
    idea: 'Stand still, hold fire, automatic aiming on.',
    autoAim: true,
    create: () => ({ decide: () => ({ mx: 0, my: 0, buttons: BTN_PRIMARY }), shop: (sim) => botShop(sim, 0) }),
  },
];
export default strategies;
