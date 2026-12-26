import type { LevelTexts } from '../types';

export const springplate: LevelTexts = {
  springplate: [
    { sounds: { form1: 'throws a player', form2: 'throws opponents', form5: 'lands' } },
    { name: 'Domino Plate', what: 'Whoever lands hits those below, and they fall over as well.', arena: 'Whoever lands gets hurt.', sounds: { form5: 'lands on others' } },
    { name: 'Quake Plate', what: 'You and your friends land with a quake that hurts and stuns everybody around.', arena: 'You land with a quake that hurts and stuns everybody around.', sounds: { form6: 'quake' } },
    { name: 'Clay Pigeons', what: 'Throws higher: your turrets shoot at whoever is in the air first, and hit them twice as hard.', arena: 'Whoever it throws lies on the ground for a moment, an easy target for your turrets.', sounds: { form2: 'high throw' } },
    { name: 'Launch Pad', what: 'Shoots them into the sky. They come down where most of the others stand and burst as fireworks.', arena: 'Whoever it throws comes down as fireworks.', sounds: { form2: 'launch', form7: 'fireworks' } },
  ],
};
