import type { LevelTexts } from '../types';

export const turret: LevelTexts = {
  turret: [
    {},
    { name: 'Flame Tower', what: 'Sweeps a cone of fire over everybody close by and sets them alight.', sounds: { form5: 'flames' } },
    { name: 'Rocket Tower', what: 'Fires rockets far into the thickest crowd. They explode and stun for a moment.', sounds: { form2: 'rocket' } },
    { name: 'Storm Tower', what: 'Lightning jumps from one to the next and stuns. When the tower falls, it strikes one last time.', sounds: { form4: 'charges', form6: 'lightning' } },
    { name: 'Bastion', what: 'A fortress with everything: twin guns for the distance, flames up close, salvos of rockets, and a shock for whoever touches it.', sounds: { form1: 'twin guns' } },
  ],
};
