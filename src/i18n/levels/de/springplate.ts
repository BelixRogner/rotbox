import type { LevelTexts } from '../types';

export const springplate: LevelTexts = {
  springplate: [
    { sounds: { form1: 'wirft einen Spieler', form2: 'wirft Gegner', form5: 'landet' } },
    { name: 'Dominoplatte', what: 'Wer landet, trifft alle darunter, und die fallen auch um.', arena: 'Wer landet, verletzt sich.', sounds: { form5: 'landet auf anderen' } },
    { name: 'Bebenplatte', what: 'Du und deine Freunde landen mit einem Beben, das alle ringsum verletzt und betäubt.', arena: 'Du landest mit einem Beben, das alle ringsum verletzt und betäubt.', sounds: { form6: 'Beben' } },
    { name: 'Tontauben', what: 'Wirft höher: Deine Geschütze schießen zuerst auf alle in der Luft und treffen sie doppelt so hart.', arena: 'Wer geworfen wird, liegt kurz am Boden, ein leichtes Ziel für deine Geschütze.', sounds: { form2: 'hoher Wurf' } },
    { name: 'Startrampe', what: 'Schießt sie in den Himmel. Sie kommen dort herunter, wo die meisten anderen stehen, und platzen als Feuerwerk.', arena: 'Wer geworfen wird, kommt als Feuerwerk herunter.', sounds: { form2: 'Start', form7: 'Feuerwerk' } },
  ],
};
