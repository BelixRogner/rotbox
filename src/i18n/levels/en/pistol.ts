import type { LevelTexts } from '../types';

export const pistol: LevelTexts = {
  pistol: [
    {},
    { name: 'Last Word', what: 'The last round of every magazine hits several times as hard, throws back and goes through three more.', arena: 'The last round of every magazine hits twice as hard and throws back.', sounds: { mode1: 'last round' } },
    { name: 'Tapper', what: 'The third hit in a row on the same opponent cracks and also hurts everybody close by.', sounds: { form1: 'third hit' } },
    { name: 'The Judge', what: 'A heavy revolver with six rounds: when a shot kills, the bullet flies on to the next one.', arena: 'A heavy revolver with six rounds. Every shot is a verdict.', sounds: { mode1: 'last round', form2: 'flies on' } },
  ],
};
