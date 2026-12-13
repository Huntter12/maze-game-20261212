// Screenshot staging: ?shot= builds a deterministic, dense mid-run state
// from the real level data — diver deep in the rings, ink trail behind,
// flood part-way in, eels closing, sonar route lit. No start screens.

import { bfsPath, cellId } from './polar-maze.js';
import { cellCenter, startDepth } from './world.js';

function placeHero(world, cell) {
  const c = cellCenter(world.level.maze, cell.r, cell.s);
  world.hero.r = cell.r; world.hero.s = cell.s;
  world.hero.x = c.x; world.hero.y = c.y;
  world.hero.tx = null; world.hero.ty = null; world.hero.moving = false;
}

function walkTrail(world, path) {
  world.trail = path.slice();
  world.explored = new Set(path.map((c) => cellId(world.level.maze, c.r, c.s)));
  // Chart a little around the route too, as a real run would.
  for (const c of path) {
    for (const dr of [-1, 0, 1]) {
      const r = c.r + dr;
      if (r < 0 || r >= world.level.maze.rings) continue;
      for (const ds of [-1, 0, 1]) {
        world.explored.add(cellId(world.level.maze, r, c.s + ds));
      }
    }
  }
  world.moves = path.length * 2 + 17;
}

function placeEel(world, index, cell) {
  const eel = world.eels[index];
  if (!eel) return;
  const c = cellCenter(world.level.maze, cell.r, cell.s);
  eel.r = cell.r; eel.s = cell.s; eel.x = c.x; eel.y = c.y;
  eel.tx = null; eel.ty = null; eel.moving = false;
}

// First solution index at/after a fraction whose ring is at most maxRing:
// stages the diver deep in the disc, never stranded on the outer shore.
function pickIndex(path, frac, maxRing) {
  const from = Math.floor(path.length * frac);
  for (let i = from; i < path.length; i++) if (path[i].r <= maxRing) return i;
  return Math.min(path.length - 1, from);
}

export function stageShot(world, shot) {
  world.shotMode = true;
  const sol = () => world.level.solution;

  if (shot === 'cover') {
    startDepth(world, 3);
    const path = sol();
    const at = pickIndex(path, 0.45, 3);
    walkTrail(world, path.slice(0, at + 1));
    placeHero(world, path[at]);
    world.level.keys[0].taken = true;
    world.keysHeld = 1;
    world.gemsGot = 7; world.score = 1240; world.combo = 3;
    world.timeLeft = world.timeTotal * 0.64;
    world.sonarPath = bfsPath(world.level.maze, path[at], world.level.keys[1]);
    world.sonarT = 4;
    placeEel(world, 0, path[Math.min(path.length - 1, at + 5)]);
    placeEel(world, 1, path[Math.max(0, at - 7)]);
    world.message = 'Sonar: route to the next key.';
    world.messageT = 9;
  } else if (shot === 'flood') {
    startDepth(world, 4);
    const path = sol();
    const at = pickIndex(path, 0.6, 2);
    walkTrail(world, path.slice(0, at + 1));
    placeHero(world, path[at]);
    world.level.keys[0].taken = true;
    world.keysHeld = 1;
    world.gemsGot = 11; world.score = 1985; world.hearts = 2;
    world.timeLeft = world.timeTotal * 0.24;
    placeEel(world, 0, path[Math.min(path.length - 1, at + 4)]);
    placeEel(world, 1, path[Math.max(0, at - 5)]);
    world.message = 'The flood is over your head — get inward!';
    world.messageT = 9;
  } else if (shot === 'gate') {
    startDepth(world, 2);
    const path = sol();
    const at = pickIndex(path, 0.8, 1);
    walkTrail(world, path.slice(0, at + 1));
    placeHero(world, path[at]);
    for (const key of world.level.keys) key.taken = true;
    world.keysHeld = world.level.keys.length;
    world.gateOpen = true;
    world.gemsGot = 9; world.score = 2310; world.combo = 4;
    world.timeLeft = world.timeTotal * 0.44;
    world.sonarPath = bfsPath(world.level.maze, path[at], world.level.gateCell);
    world.sonarT = 4;
    placeEel(world, 0, path[Math.max(0, at - 6)]);
    world.message = 'GATE OPEN — swim for the EXIT at the centre!';
    world.messageT = 9;
  } else if (shot === 'complete') {
    startDepth(world, 3);
    const path = sol();
    walkTrail(world, path);
    placeHero(world, world.level.gateCell);
    for (const key of world.level.keys) key.taken = true;
    world.keysHeld = world.level.keys.length;
    world.gateOpen = true;
    world.gemsGot = 13; world.score = 3475; world.stars = 3;
    world.timeLeft = world.timeTotal * 0.39;
    world.phase = 'level-complete';
  } else {
    startDepth(world, 1);
  }
  world.phase = shot === 'complete' ? 'level-complete' : 'play';
  world.time = 12.34; // fixed animation phase: identical frames every run
}
