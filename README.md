# Rotbox

A top-down zombie roguelike for 1 to 4 players, on one screen, online or both at once. Runs right in the browser. Inspired by Boxhead and Brotato.

**Play: https://rotbox.maxkroner.de**

![Rotbox: wave 10 with a boss](docs/screenshot.jpg)

## How it plays

- Survive waves of zombies. Every fifth wave brings a boss.
- Running away forever does not work: when a wave takes too long, the zombies become faster than you.
- Moving and aiming are separate: you can walk backwards and keep shooting, but you are slower then. Attacking slows you too, the more the heavier the weapon, and strong guns push you away from where you aim. If you do not aim, you face where you walk.
- You carry two weapons (melee or ranged, any mix), a utility that gets you out of trouble and a special that does the damage, both with a cooldown. Each character also has a passive that works all the time.
- Pick a character on the title screen or in the online lobby with left and right. Each has its own strengths, weaknesses and start gear, see [Characters](#characters).
- Between waves you go shopping: health, items, weapons and abilities. The offers are random every time.
- The shop has three pages per player: the offers with what they would change, your own stats explained, and the statistics of the last round and the whole run. Tab turns the pages, on keyboard 2 it is Num +, on a controller Back. Enter buys whatever is selected, left and right choose the slot of a new weapon.
- Guns run empty, reserve ammunition never does: magazines, single shells, rounds or grenades, a fuel tank, an ammunition belt. Throwing weapons and magic staffs work the same way, with blades, bottles and mana; bows take their time with every arrow, and the giant shuriken has to come back first. An empty gun is reloaded by itself, the reload button does it at any time. Attacking, switching the weapon or using an ability cancels a reload, walking and aiming do not. A magazine, tank or belt then starts over; single rounds that are already in stay, and a new pull of the trigger fires them. The rare and expensive endless supply ends reloading for good.
- Health does not come back by itself. Buying a weapon you already own upgrades it.
- In co-op every coin counts for everyone. The fallen return after the wave with half their health.
- Melee swats acid balls away, red barrels explode.
- The Knight carries only blades and shields. Holding the button of a shield raises it: it takes what comes from the front until it breaks, and refills while lowered. Raised just in time it costs nothing, stuns the biter and throws acid back.

### Characters

| Character | Utility | Special | Passive |
|---|---|---|---|
| All-Rounder | Dash | Grenade | Haggler: more coins |
| Acrobat | Dive Roll | Grenade | Nimble: avoids some hits |
| Bulldozer | Ram: knock over everything in the way | Shockwave | Spikes: whoever bites gets hurt |
| Gunner | Dive Roll, which also loads both guns | Bullet Storm: fire all around without using ammunition | Akimbo: fires both guns at once, one button each, and kills bring back ammunition |
| Tinkerer | Teleporter: a jump through crowds and walls | Turret | Overcharge: kills recharge the abilities |
| Ninja | Vanish: unseen, but cannot attack | Shadow Clone: a decoy that bursts, press again to swap places | Ambush: double damage after showing up again, blades hit harder from behind |
| Necromancer | Wraith Walk: untouchable ghost, heals skeletons | Raise Dead: one skeleton per soul | Souls: deaths nearby give souls |
| Medic | First Aid Pack: heals the first hurt player who steps on it | Defibrillator: hold it next to a fallen friend to revive them in the middle of a wave, as long as no zombie comes close and nothing hits the medic; otherwise a shock all around | Bedside Manner: the medic and friends nearby slowly heal |
| Knight | Shield Bash: rush forward, safe from the front | Challenge: every zombie around comes for you | Bulwark: plate armor |

Utility and special belong to the character and cannot be swapped. Both have five levels and start out feeble on purpose: every visit to the shop offers the next level of one of them, and shows what it improves. Items add passive effects.

### Controls

| | Move | Aim | Primary weapon | Secondary weapon | Utility | Special | Reload | Pause |
|---|---|---|---|---|---|---|---|---|
| Controller | left stick | right stick | RT / A | LT / X | LB / B | RB / Y | click right stick | Start |
| Keyboard + mouse | WASD | mouse | left button or Space | right button, left Alt or V | Q | E | R | Esc |
| Keyboard 1 | WASD | arrow keys | Space | left Alt or V | Q | E | R | Esc |
| Keyboard 2 | arrow keys | where you walk | Num 1 | Num 2 | Num 3 | Num 5 | Num 0 | Num Enter |

Everyone joins on the title screen with their primary weapon button; for keyboard + mouse, click on one of the player slots. It uses the same keys as keyboard 1, so only one of the two can play: joining with the other one takes over the seat. Starting a game with a click and without joining also means keyboard + mouse. In menus the mouse clicks, and Space and V work as on keyboard 1.

Keyboard 1 can also use J, K, L and I. These are the defaults: every key and button can be changed under Settings, on the title screen and in the pause menu, and is remembered in this browser. There, players can also switch to another device in the middle of a game. In menus the default keys always work. When somebody plays with keyboard 2, keyboard 1 aims where it walks.

`M` toggles sound, `F` fullscreen, `F3` shows performance data. Under Settings → Graphics there are an FPS limit, the resolution, fewer effects and an FPS counter. The interface is available in English and German.

The lab, the last entry of the title menu, is an open arena for trying every weapon, ability and item against every enemy, with a panel for the mouse that also measures the damage. Lab runs never count as a personal best. A showcase at the left (`B`) presents characters, weapons, abilities and items with pictures: one click tries them, ready-made scenes put fitting enemies there, a demo lets the computer play, and thumbs and notes can be copied as text.

## Playing online

1. Everyone sitting at your screen joins with their controller, keyboard or mouse.
2. Choose "Create online game" and share the four-letter code or the link.
3. Others join with the code, also with several players at their screen and also while the game is running.

The game lives on the server. If somebody drops out, a bot plays their character for 90 seconds. The browser reconnects by itself, and joining again with the same code brings the character back. The shop closes after 60 seconds so that nobody blocks the others.

## Development

```bash
npm install
npm run dev          # client with hot reload
npm run dev:server   # game server on port 8080, only needed for online games
npm test             # game logic, protocol and netcode (Vitest)
npm run test:e2e     # real Chrome with simulated controllers and several online players (Playwright)
npm run build
```

Useful URL parameters: `?stress=2000` (stress test), `?bot=1` (computer plays), `?seed=5` (fixed randomness), `?renderer=webgpu` (WebGPU instead of WebGL), `?lab=knight` (the lab with this character right away), `?lag=150` (artificial ping for online games), `?lang=de`.

## Structure

| Path | Content |
|---|---|
| `src/sim/` | The complete game logic without browser or graphics. Fixed 60 Hz tick, the same seed and inputs give the same run. |
| `src/sim/content.ts` | **Balancing:** weapons, abilities, items, zombies, waves and prices |
| `src/render/` | Drawing with PixiJS 8 (WebGL or WebGPU). All graphics are drawn at startup. |
| `src/net/` | Wire format and the client side of online games |
| `server/` | Game server: rooms, codes, bots for disconnected players |
| `src/i18n/` | Texts. To add a language, copy `en.ts`, translate it and register it in `index.ts`. |
| `src/input.ts` | Controllers, keyboard and mouse |
| `src/audio.ts` | Sounds and music, synthesized live |
| `src/ui.ts`, `src/shop.ts` | Lobby, HUD, menus, and the shop |
| `src/statinfo.ts` | Explains stats in concrete numbers, with the formulas of the game |
| `src/sim/tally.ts` | Statistics per wave and run, written by the simulation and never read by it |

### How online games work

- The server runs the same simulation as the browser at 60 Hz and is the only one to decide about hits, money and health.
- Clients send their inputs 60 times per second and receive a compact snapshot 20 times per second, about 0.5 Mbit/s with 300 zombies.
- Own players are predicted immediately with the same code and corrected when the server answers. Everything else is shown about 0.1 s in the past and interpolated.
- Bullets, blood and coins are animated by each client itself, only the actions are sent.

## Deploying

Merging does not publish anything. Max and Felix can put the current `main` branch online:

- on GitHub: Actions > Deploy > "Run workflow", or
- in a terminal: `npm run deploy` (needs the [GitHub CLI](https://cli.github.com))

GitHub builds, runs the unit tests and a short browser check, then the home server picks up the result within about a minute. The run turns green once the new version is really online, and red if a test fails or the new version does not start; in that case the old one stays online. **Every deployment ends the online games that are running.**

To go back to an older version, open its run and choose "Re-run all jobs" (possible for 30 days). `https://rotbox.maxkroner.de/version.json` shows what is online.

## Hosting

`npm run build` creates `dist/` (static files for any web server) and `dist-server/server.mjs` (a single file for Node 22 or newer). The web server has to forward `/ws` to the game server.

| Variable | Meaning | Default |
|---|---|---|
| `PORT`, `HOST` | Address of the game server | `8080`, `127.0.0.1` |
| `SOCKET` | Path of a Unix socket to use instead of a port | none |
| `ORIGINS` | Allowed page origins, comma separated | all |
| `MAX_ROOMS` | Maximum number of games at once | 20 |

`/healthz` reports status and load.

## License

MIT
