# maze-game-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Huntter12/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Huntter12/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**⟳ TILTWORKS — The Rotating Maze.** An isometric factory maze where whole square sections of the maze itself — the violet and amber **rotating plates** — turn 90° on a countdown, carrying corridors, keys, power cores, conveyor belts, patrol bots and your robot round with them. Press **SPACE** to turn the plates on your own terms: open a shortcut, swing a key within reach, or rotate a hunting patrol bot away from you. Grab keys in the dead ends, unlock barred gates, hoard power cores and charge cells with a combo multiplier, ride or fight the conveyor belts, spend scan pulses to reveal fresh corridors, and reach the green EXIT portal before the clock runs out — while patrol bots hunt you with real BFS pathfinding (a touch costs one of three hearts and knocks you back along your trail). Sprint on a stamina bar, oil slicks drag your wheel, and the map panel fills in as you drive, plate outlines and bot dots and all. Five levels of growing mazes (one plate, then two), par time/moves and a three-star rating on the HUD, and a click-to-route line drawn dashed over corridors you have actually found. Keyboard + mouse, offline, no assets — every sound is synthesized WebAudio.

## Run it

```sh
node serve.ts
# then open http://localhost:8080/game/
```

Or open `game/index.html` directly in a desktop browser. Controls: WASD / arrows drive (any key cancels the route), hold Shift to sprint, click a found corridor or the map panel to set a waypoint, **Space turns the rotating plates**, F fires a scan pulse, R retries the level, P pauses, M mutes, 1–5 revisit unlocked levels.

## How it is built

- `game/src/maze-gen.js` — seeded maze generation: loops, barred gates on the solution route, keys guaranteed reachable before their gate, power cores, charge cells, patrol-bot spawns, oil slicks, conveyor belts, and rotating-plate placement (never covering start, exit or a gate; always covering a stretch of the solution route).
- `game/src/world.js` — rules and state: glide movement, sprint stamina, gates, conveyors, scan pulses, countdown, BFS patrol-bot hunting with hearts/knockback, cell combos, scoring vs par, stars, progression, and `rotatePlates` — the rigid 90° turn of tiles, map, pickups, belts, bots and robot (four turns restore the carved maze, so a plate can delay you but never trap you).
- `game/src/render.js` — the isometric factory: coral wall-blocks with lit tops, cream checker floor, slate unfound corridors, plate outlines with countdown badges, EXIT portal, patrol bots.
- `game/src/chart-map.js` — the map panel that fills in as you explore, with plate outlines, bot dots and a bearing needle to EXIT.
- `game/src/route-ink.js` — click-to-route pathfinding over found corridors only; a plate turn voids the route.
- `game/src/hero.js`, `game/src/hud.js` — the one-eyed teal robot and the big-number HUD (plate countdown pill, hearts, cells, stamina, danger ribbon).
- `game/src/audio.js`, `game/src/input.js`, `game/src/shots.js`, `game/src/rng.js`, `game/src/main.js` — synthesized sound, keyboard/mouse, deterministic screenshot staging, seeded randomness, boot.
- `main.ts` — copies `game/` + `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
