# Rotbox

A top-down zombie roguelike for 1 to 4 players, on one screen, online or both at once. Runs right in the browser. Inspired by Boxhead and Brotato.

**Play: https://rotbox.maxkroner.de**

![Rotbox: wave 10 with a boss](docs/screenshot.jpg)

## How it plays

- Survive waves of zombies. Every fifth wave brings a boss.
- Running away forever does not work: when a wave takes too long, the zombies become faster than you.
- Moving and aiming are separate: you can walk sideways or backwards and keep shooting, but you are only at full speed towards where you look. If you do not aim, you face where you walk.
- Automatic aiming can be switched on in the menu. It turns sluggishly towards the nearest zombie, aiming by hand is faster.
- You carry two weapons (melee or ranged, any mix) and two abilities with a cooldown.
- Pick a character on the title screen or in the online lobby with left and right. Each has its own strengths, weaknesses and start gear: All-Rounder, Acrobat, Bulldozer, Gunner and Tinkerer.
- Between waves you go shopping: health, items, weapons and abilities. The offers are random every time.
- Guns run empty, reserve ammunition never does: magazines, single shells, rounds or grenades, a fuel tank, an ammunition belt. An empty gun is reloaded by itself, the reload button does it at any time. Attacking, switching the weapon or using an ability cancels a reload, walking and aiming do not. A magazine, tank or belt then starts over; single rounds that are already in stay, and a new pull of the trigger fires them. The rare and expensive endless supply ends reloading for good.
- Health does not come back by itself. Buying a weapon or ability you already own upgrades it.
- In co-op every coin counts for everyone. The fallen return after the wave with half their health.
- Melee swats acid balls away, red barrels explode.

| | Move | Aim | Primary weapon | Secondary weapon | Ability 1 | Ability 2 | Reload | Menu |
|---|---|---|---|---|---|---|---|---|
| Controller | left stick | right stick | RT / A | LT / X | LB / B | RB / Y | click right stick | Start |
| Keyboard | WASD | mouse or arrow keys | left mouse button / Space | right mouse button / V | Q | E | R | Esc |

Join with `A` on a controller or `Space` on the keyboard. Keyboard and mouse belong together, so one player per computer can use them, everybody else needs a controller. Starting a game without joining means playing with the keyboard.

Mouse and arrow keys both aim all the time, whatever was used last counts. Letting go of the arrow keys gives the aim back to the walking direction or to automatic aiming, the mouse keeps it. Every run starts with the keys until the mouse is moved or clicked, and a small bump does not count. The labels at the bottom show the mouse buttons while the mouse aims.

The keyboard can also use J, K, L and I. These are the defaults: every key and button except the one for the menu can be changed under Settings, on the title screen and in the pause menu, and is remembered in this browser. A new key leaves the mouse button of the same action alone and the other way round. In menus the mouse clicks and the default keys always work. In the online lobby everybody sees what the others play with.

The pause menu belongs to the player who opened it, nobody else at the screen can operate it. Its first entry switches to another device in the middle of a game. If a controller is missing, the keyboard and free controllers can step in for it.

Everyone can enter a name in their player slot, on the title screen or in the online lobby. It is remembered in the browser and online everybody sees it. Typing needs a keyboard, also for players with a controller.

`M` toggles sound, `F` fullscreen, `F3` shows performance data. The settings have an FPS counter. The interface is available in English and German.

The catalog in the title menu lists every character, weapon, ability, item and enemy with its description and values, also per tier. Up and down scroll, left and right change the section, the mouse wheel works as well.

The lab in the title menu is an open arena for trying every weapon, ability and item against every enemy, with a panel for the mouse that also measures the damage. Lab runs never count as a personal best.

## Playing online

1. Everyone sitting at your screen joins, one with the keyboard and the others with controllers.
2. Choose "Create online game" and share the four-letter code or the link.
3. Others join with the code, also with several players at their screen and also while the game is running.

The game lives on the server. If somebody drops out, a bot plays their character for 90 seconds. The browser reconnects by itself, and joining again with the same code brings the character back. The shop closes after 60 seconds so that nobody blocks the others.

Opening the menu pauses the game for everybody. The others see who it was and can use their own menu meanwhile, but only that player can continue. Then a countdown from 3 runs for everybody.

## Development

```bash
npm install
npm run dev          # client with hot reload
npm run dev:server   # game server on port 8080, only needed for online games
npm test             # game logic, protocol and netcode (Vitest)
npm run test:e2e     # real Chrome with simulated controllers and several online players (Playwright)
npm run build
```

Useful URL parameters: `?stress=2000` (stress test), `?bot=1` (computer plays), `?seed=5` (fixed randomness), `?renderer=webgpu` (WebGPU instead of WebGL), `?lag=150` (artificial ping for online games), `?lang=de`.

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
| `src/ui.ts` | Lobby, HUD, shop, menus |
| `src/catalogue.ts` | The catalog. It takes everything from `content.ts` and tries out in a small simulation what is not written down there. |
| `src/icons.ts` | What every thing looks like in the interface. Only the catalog uses it so far. |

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
