# maze-game-20261212

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/Huntter12/maze-game-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/Huntter12/maze-game-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**🌊 FLOODRING — Escape the Rising Ring.** A circular maze: concentric rings, one golden **EXIT** gate at the centre, and a flood closing in from the outer shore ring by ring. The water *is* the clock — drawn as a foam-edged annulus swallowing the corridors, a countdown ring hugging the disc, and giant seconds on the panel — so every wrong turn is paid for in dry ground, and standing in the flood costs hearts. Swim inward as the brass-helmet diver, grab the keys that unbar the gate, dodge eels that hunt you by real BFS pathfinding (a bite costs one of three hearts), and snatch gems from the outer rings before they flood — grab-or-lose, with a combo multiplier. Sonar (**F**) pings the route to the next key or the open gate; clicking a corridor plots a swim route; the chart panel fills sector by sector as you explore, flood front and all. Five rings of growing labyrinths (more rings, sectors, keys and eels, faster water), sprint stamina, three-star ratings, timed and step-counted runs. Keyboard + mouse, offline, no assets — every sound is synthesized WebAudio.

## Run it

```sh
node serve.ts
# then open http://localhost:8080/game/
```

Or open `game/index.html` directly in a desktop browser. Controls: WASD / arrows swim in screen direction (hold to keep swimming), click a corridor to plot a route, **F** sonar route ping, hold Shift to sprint, R retries the ring, P pauses, M mutes, 1–5 revisit unlocked rings.

## How it is built

- `game/src/polar-maze.js` — seeded ring-labyrinth generation: randomised spanning tree over rings × sectors (arc + spoke walls), a braid pass for loops and route choices, keys placed deep, gems weighted to the flood-first outer rings, eel spawns, and the shore → keys → gate solution.
- `game/src/world.js` — rules and state: screen-direction swimming, click-to-route, sprint stamina, gem combos, sonar, BFS eel hunting with hearts, and the flood itself (front radius from the countdown; slow + heart drain while submerged; gate entry from the inner ring).
- `game/src/render.js` — the disc: thick navy arc/spoke walls, sand corridors that brighten as explored, orange ink trail, cyan sonar route, foam-edged flood annulus with bubbles, giant golden EXIT gate with lock bars and beacon, segmented eels with danger ribbons, and the huge brass-helmet diver with a YOU tag.
- `game/src/hud.js` — side panel: giant flood seconds + draining bar, hearts/keys/gems/score boxes, steps, combo, stamina, and the miniature ring chart that fills as you swim; phase overlays (title, clear, champion, flood-wins, pause).
- `game/src/audio.js`, `game/src/input.js`, `game/src/shots.js`, `game/src/rng.js`, `game/src/main.js` — synthesized sound, keyboard/mouse, deterministic screenshot staging, seeded randomness, boot.
- `main.ts` — copies `game/` + `screenshots/` to the output directory (cleaning only its contents) and writes `dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, unchanged).
