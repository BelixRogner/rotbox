# Rotbox: rules for agents

- Everything in this repository is in English: code, comments, docs, tests, commit messages, pull requests. Only `src/i18n/de.ts` contains German.
- No visible text outside `src/i18n/`. New texts go into `en.ts` and every other language.
- No emojis and no symbol characters (arrows, check marks, shapes) anywhere, a test looks for them. Pictures come only from `icon()` in `src/icons.ts`. Whatever is added to `content.ts` needs an SVG of its own in `src/icons/`, drawn after `docs/icon-style.md`.
- `src/sim/` stays free of DOM, Pixi, `Math.random()` and the clock. Randomness only through `sim.rng`, otherwise determinism and the online mode break.
- Effects, sound and menus react to `sim.events`. The simulation does not know them.
- Zombies and bullets live in flat arrays. Copy new fields in `removeDead()` and `stepBullets()` as well.
- What makes a character special lives in one file each: rules in `src/sim/kits/`, looks and sounds in `src/render/looks/`, tests in `tests/unit/kits/`. `src/sim/units.ts` has allies, structures and ground effects.
- Whatever a character may carry is decided by `slots` in `CHARACTERS`. Old saves keep weapons that no longer fit.
- The browser never shows a scrollbar: the game fills the window, whatever its size. No `overflow: auto` on `html`, `body` or `.screen`, only contents inside a menu scroll. `tests/e2e/viewport.spec.ts` checks every screen in small windows, new screens belong in there.
- No `else if` chains: use tables, `switch` or early returns.
- Balancing only in `src/sim/content.ts`.
- Online: the server decides, clients predict. New state that clients need goes into `src/net/protocol.ts` (encoder and decoder). New events need an entry in `EVENTS`. Code behind `replica` must never change health, money or phases.
- `stepPlayer()` runs on the server and as prediction in the browser. It may only depend on the player, the input, the map and the barrels.
- Before every commit: `npm run build && npm test`. Also `npm run test:e2e` after changes to input, interface or netcode.
- Merging does not deploy. `npm run deploy` publishes `origin/main` through GitHub Actions and ends running online games, so only do it when asked to.
