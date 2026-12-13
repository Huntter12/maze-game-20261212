// Deterministic screenshot staging (?shot=cover|rotate|scan|complete):
// real game states, posed mid-run — robot large on a rotating plate, the
// countdown badge flashing, route decision dashed, patrol bot hunting,
// map filling. The same code the player plays, frozen at its best moment.

import { idx, shortestPath } from './maze-gen.js';
import { revealAround } from './chart-map.js';
import { findInkRoute } from './route-ink.js';
import { completeDepth, rotatePlates, startDepth } from './world.js';

function revealAlong(world, path, radius) {
  for (const p of path) revealAround(world, p.x, p.y, radius);
}

function placeHero(world, p) {
  world.hero.x = p.x; world.hero.y = p.y;
  world.hero.px = p.x; world.hero.py = p.y;
  world.hero.tx = null; world.hero.ty = null;
  world.hero.walkPhase = 2.1;
}

function seedParticles(world, cx, cy, colours, n = 26) {
  world.particles = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 0.25 + ((i * 37) % 10) / 14;
    world.particles.push({
      x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.8,
      vx: Math.cos(a), vy: Math.sin(a) - 0.6,
      t: 0.18, life: 0.9, colour: colours[i % colours.length], r: 0.07,
    });
  }
}

function poseBot(world, tile, alert = true) {
  const bot = world.bots[0];
  if (!bot) return;
  bot.x = tile.x; bot.y = tile.y; bot.px = tile.x; bot.py = tile.y;
  bot.tx = null; bot.ty = null; bot.alert = alert; bot.phase = 1.2;
  revealAround(world, tile.x, tile.y, 2.4);
}

function poseRun(world, heroIndex, solution) {
  world.trail = solution.slice(Math.max(0, heroIndex - 26), heroIndex + 1).map((q) => ({ ...q }));
  world.hearts = 3; world.stamina = 0.72;
  world.gemsGot = Math.min(9, world.level.gems.length - 3);
  world.level.gems.slice(0, world.gemsGot).forEach((g) => { g.taken = true; });
  for (const g of world.level.gems) if (!g.taken) revealAround(world, g.x, g.y, 1.6);
}

// The solution tile inside `plate` nearest its centre: the robot stands
// mid-plate with the whole turning section framed around it.
function plateCentreTile(solution, plate) {
  const cx = plate.x + plate.size / 2, cy = plate.y + plate.size / 2;
  let best = -1, bestD = 1e9;
  solution.forEach((p, i) => {
    if (p.x < plate.x || p.x >= plate.x + plate.size || p.y < plate.y || p.y >= plate.y + plate.size) return;
    const d = Math.abs(p.x - cx) + Math.abs(p.y - cy);
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

export function stageShot(world, name) {
  world.shotMode = true;
  world.time = 2.6;
  startDepth(world, 3);
  const { solution, plates, gates } = world.level;

  if (name === 'cover') {
    // Mid-run Level 3, robot standing ON violet Plate A three seconds
    // before it turns: outline flashing, countdown badge red, key in hand,
    // dashed route to the locked gate, patrol bot three tiles behind.
    const plate = plates[0];
    gates[0].open = true;
    revealAlong(world, solution, 3.0);
    revealAround(world, world.level.exit.x, world.level.exit.y, 2.2);
    for (const key of world.level.keys) revealAround(world, key.x, key.y, 2.2);
    for (const core of world.level.cores) revealAround(world, core.x, core.y, 1.8);
    const heroIndex = plateCentreTile(solution, plate);
    placeHero(world, solution[heroIndex]);
    world.hero.facing = 1;
    world.keysHeld = 1;
    world.level.keys.forEach((k) => { k.taken = true; });
    world.coresGot = 4;
    world.level.cores.slice(0, 4).forEach((c) => { c.taken = true; });
    world.score = 2750;
    world.moves = 154;
    world.timeLeft = 82.4;
    world.elapsed = world.level.cfg.clock - world.timeLeft;
    world.rotateIn = 2.6;
    world.route = findInkRoute(world, gates[1]) || findInkRoute(world, solution[Math.min(solution.length - 1, heroIndex + 12)]);
    world.waypoint = world.route ? { ...world.route[world.route.length - 1] } : null;
    poseRun(world, heroIndex, solution);
    poseBot(world, solution[Math.max(0, heroIndex - 3)]);
    world.danger = 3;
    world.floaters = [{ text: '+175  COMBO x4', x: world.hero.x + 0.5, y: world.hero.y - 0.5, t: 0.2, colour: '#ff3d71' }];
    world.message = 'Plate A turns in 3s — SPACE turns it NOW, on your terms!';
    world.messageT = 99;
    seedParticles(world, world.hero.x + 0.5, world.hero.y + 0.8, ['#b9a5ff', '#ffd34d'], 12);
  } else if (name === 'rotate') {
    // The plates have JUST turned 90 degrees: banner up, outline glowing,
    // robot riding amber Plate B, fresh route plotted through the new maze.
    const plate = plates[1] || plates[0];
    gates[0].open = true;
    revealAlong(world, solution, 3.0);
    revealAround(world, world.level.exit.x, world.level.exit.y, 2.2);
    const heroIndex = plateCentreTile(solution, plate);
    placeHero(world, solution[heroIndex]);
    world.hero.facing = 1;
    world.keysHeld = 1;
    world.level.keys.forEach((k) => { k.taken = true; });
    world.coresGot = 3;
    world.level.cores.slice(0, 3).forEach((c) => { c.taken = true; });
    world.score = 1900;
    world.moves = 141;
    world.timeLeft = 98.6;
    world.elapsed = world.level.cfg.clock - world.timeLeft;
    poseRun(world, heroIndex, solution);
    poseBot(world, solution[Math.max(0, heroIndex - 5)]);
    world.danger = 5;
    world.phase = 'play';
    rotatePlates(world, true); // the real mechanic, fired for the camera
    // If this orientation seals the way out, turn again (deterministic):
    // the shot must show a replanned route, not a sealed robot.
    for (let guard = 0; guard < 3; guard++) {
      const probe = shortestPath(world.level.maze, { x: world.hero.x, y: world.hero.y }, world.level.exit);
      if (probe) break;
      world.rotateCooldown = 0;
      rotatePlates(world, true);
    }
    world.rotateAnim = 0.5;
    world.banner = { text: '⟳ PLATES ROTATED 90°!', sub: 'Every corridor on the plates just moved. Replot your route!', t: 0.6 };
    world.message = '';
    world.messageT = 0;
    // Reveal the NEW way through and plot the replanned route on it.
    const fresh = shortestPath(world.level.maze, { x: world.hero.x, y: world.hero.y }, world.level.exit);
    if (fresh) revealAlong(world, fresh, 3.4);
    revealAround(world, world.hero.x, world.hero.y, 4);
    world.route = findInkRoute(world, world.level.exit)
      || (fresh && fresh.length > 8 ? findInkRoute(world, fresh[8]) : null);
    world.waypoint = world.route ? { ...world.route[world.route.length - 1] } : null;
    seedParticles(world, world.hero.x + 0.5, world.hero.y + 0.5, ['#b9a5ff', '#ffd34d', '#ffffff'], 30);
  } else if (name === 'scan') {
    // Level 4 scan pulse: fresh corridors blazing onto the map, a power
    // core just claimed, 18 seconds on the clock, plate about to turn.
    startDepth(world, 4);
    const sol4 = world.level.solution;
    const anchor = sol4[Math.floor(sol4.length * 0.55)];
    const core = world.level.cores
      .slice()
      .sort((a, b) => (Math.abs(a.x - anchor.x) + Math.abs(a.y - anchor.y)) - (Math.abs(b.x - anchor.x) + Math.abs(b.y - anchor.y)))[0];
    revealAlong(world, sol4.slice(0, Math.floor(sol4.length * 0.88)), 3.3);
    revealAround(world, world.level.exit.x, world.level.exit.y, 2.2);
    world.level.gates[0].open = true;
    placeHero(world, core);
    revealAround(world, core.x, core.y, 6.2);
    world.coresGot = 5;
    world.level.cores.slice(0, 4).forEach((c) => { c.taken = true; });
    core.taken = true;
    world.keysHeld = 1;
    world.level.keys.forEach((k) => { k.taken = true; });
    world.scans = 2;
    world.score = 4100;
    world.moves = 214;
    world.timeLeft = 18.4;
    world.elapsed = world.level.cfg.clock - world.timeLeft;
    world.rotateIn = 4.2;
    world.scanRing = { x: core.x + 0.5, y: core.y + 0.5, t: 0.42 };
    poseRun(world, Math.floor(sol4.length * 0.55), sol4);
    poseBot(world, sol4[Math.max(0, Math.floor(sol4.length * 0.55) - 4)]);
    world.danger = 4; world.hearts = 2; world.stamina = 0.3;
    world.floaters = [{ text: '+1 POWER CORE · +250', x: core.x + 0.5, y: core.y - 0.35, t: 0.25, colour: '#ffffff' }];
    world.banner = { text: '⚠ 18 SECONDS LEFT!', sub: 'Scan pulse fired — fresh corridors on the map. Sprint for EXIT!', t: 0.6 };
    world.message = '';
    world.messageT = 0;
    seedParticles(world, core.x + 0.5, core.y + 0.5, ['#35d3e8', '#ffffff', '#ffd34d'], 30);
  } else if (name === 'complete') {
    // Factory mastered: Level 5 fully mapped, robot at the EXIT portal.
    startDepth(world, 5);
    const { maze } = world.level;
    for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) world.explored.add(idx(maze, x, y));
    world.level.gates.forEach((g) => { g.open = true; });
    world.level.keys.forEach((k) => { k.taken = true; });
    world.coresGot = 7;
    world.level.cores.slice(0, 7).forEach((c) => { c.taken = true; });
    placeHero(world, world.level.exit);
    world.hero.facing = -1;
    world.moves = 231;
    world.timeLeft = 64.2;
    world.elapsed = 118.4;
    world.score = 8450;
    world.totalTime = 412.6;
    world.totalMoves = 812;
    world.totalCores = 22;
    world.hearts = 3;
    world.gemsGot = 17;
    world.level.gems.slice(0, 17).forEach((g) => { g.taken = true; });
    world.trail = world.level.solution.slice(-30).map((q) => ({ ...q }));
    world.rotations = 14;
    completeDepth(world); // sets phase 'champion' + result from staged numbers
    world.message = '';
    world.messageT = 0;
    seedParticles(world, world.hero.x + 0.5, world.hero.y + 0.5, ['#ffd34d', '#ffffff', '#35d3e8'], 36);
  }
  world.phase = name === 'complete' ? 'champion' : 'play';
  return world;
}
