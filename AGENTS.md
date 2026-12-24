# Rotbox: rules for agents

- Everything in this repository is in English: code, comments, docs, tests, commit messages, pull requests. Only `src/i18n/de.ts` contains German.
- No visible text outside `src/i18n/`. New texts go into `en.ts` and every other language.
- `src/sim/` stays free of DOM, Pixi, `Math.random()` and the clock. Randomness only through `sim.rng`, otherwise determinism and the online mode break.
- Effects, sound and menus react to `sim.events`. The simulation does not know them.
- Zombies and bullets live in flat arrays. Copy new fields in `removeDead()` and `stepBullets()` as well.
- Balancing only in `src/sim/content.ts`.
- Online: the server decides, clients predict. New state that clients need goes into `src/net/protocol.ts` (encoder and decoder). New events need an entry in `EVENTS`. Code behind `replica` must never change health, money or phases.
- `stepPlayer()` runs on the server and as prediction in the browser. It may only depend on the player, the input, the map and the barrels.
- Before every commit: `npm run build && npm test`. Also `npm run test:e2e` after changes to input, interface or netcode.
- Merging does not deploy. `npm run deploy` publishes `origin/main` through GitHub Actions and ends running online games, so only do it when asked to.
