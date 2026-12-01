# Emberfall Isle — Survive the Ashen Isle

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/marwankickup/best-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/marwankickup/best-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Entry for the [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) bounty on make.fun.

Shipwrecked on Emberfall Isle. Survive five days: gather wood, stone, berries and
fiber, craft a campfire, torch and spear, keep your hunger and warmth up — and
when the sun goes down, the ember wolves come hunting. Build the Signal Pyre
and be rescued.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). No network, no build step.

- **WASD / arrows** — move
- **Click** — gather / chop / attack
- **E** — eat a berry
- **C** — crafting panel, **1–5** — quick craft
- **Goal** — craft the Signal Pyre (5) and survive 5 days

## Layout

- `game/index.html` — the page
- `game/src/main.js` — boot, loop, rules and interactions
- `game/src/world.js` — seeded island generation and collision
- `game/src/player.js` — the survivor: movement, stats, gathering, fighting
- `game/src/enemies.js` — ember wolves: spawn, chase, bite
- `game/src/crafting.js` — inventory and recipes
- `game/src/render.js` — world, creatures, light and HUD
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/input.js` — keyboard + mouse state
- `game/src/shots.js` — deterministic staging for the entry's screenshots
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
