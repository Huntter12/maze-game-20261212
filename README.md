# maze-game-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Huntter12/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Huntter12/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**EMBERCROWN — Labyrinth of the Sunken Crown.** Race a sunlit jungle labyrinth for the Sunken Crown: grab golden keys in the dead ends, unlock barred gates (every river arrow reverses when you do), hoard gems with a combo multiplier and sun relics worth detouring for, and reach the glowing Crown Gate before the countdown ends — while stone sentinels hunt you through the corridors with real BFS pathfinding (a touch costs one of three hearts and knocks you back along your breadcrumb trail). Sprint on a stamina bar, ride or fight the river tiles, spend lantern flares to reveal fresh corridors, and watch the map fill in as you run, sentinel dots and all. Five levels of growing mazes, par time/moves and a three-star rating on the HUD, mud that drags your boots, and a click-to-route line drawn dashed over corridors you have actually found. Keyboard + mouse, offline, no assets — every sound is synthesized WebAudio.

## Run it

```sh
node serve.ts
# then open http://localhost:8080/game/
```

Or open `game/index.html` directly in a desktop browser. Controls: WASD / arrows run (any key cancels the route), hold Shift to sprint, click a found corridor or the map panel to set a waypoint, Space / F fires a lantern flare, R retries the level, P pauses, M mutes, 1–5 revisit unlocked levels.

## How it is built

- `game/src/maze-gen.js` — seeded maze generation: loops, barred gates on the solution route, keys guaranteed reachable before their gate, sun relics, gems, sentinel spawns, mud, rivers.
- `game/src/world.js` — rules and state: glide movement, sprint stamina, gates, rivers, flares, countdown, BFS sentinel hunting with hearts/knockback, gem combos, scoring vs par, stars, progression.
- `game/src/chart-map.js` — the map panel that fills in as you explore, with gems, sentinel dots and a bearing needle to EXIT.
- `game/src/route-ink.js` — click-to-route pathfinding over found corridors only.
- `game/src/render.js`, `game/src/hero.js`, `game/src/hud.js` — the jungle labyrinth, the caped crown-hunter, stone sentinels, and the big-number HUD (hearts, gems, stamina, danger ribbon).
- `game/src/audio.js`, `game/src/input.js`, `game/src/shots.js`, `game/src/rng.js`, `game/src/main.js` — synthesized sound, keyboard/mouse, deterministic screenshot staging, seeded randomness, boot.
- `main.ts` — copies `game/` + `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
