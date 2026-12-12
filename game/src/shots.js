// Deterministic screenshot staging (?shot=cover|gate|flare|complete): real
// game states, posed mid-run — hero in frame, route decision drawn, HUD
// numbers live, chart filling. The same code the player plays, frozen.

import { idx } from './maze-gen.js';
import { revealAround } from './chart-map.js';
import { findInkRoute } from './route-ink.js';
import { completeDepth, startDepth } from './world.js';

function revealAlong(world, path, radius) {
  for (const p of path) revealAround(world, p.x, p.y, radius);
}

function placeHero(world, p) {
  world.hero.x = p.x; world.hero.y = p.y;
  world.hero.px = p.x; world.hero.py = p.y;
  world.hero.tx = null; world.hero.ty = null;
  world.hero.walkPhase = 2.1;
}

// Pick a solution tile a few steps before `target` that keeps both hero and
// target inside the 1280x480 frame.
function approachTile(solution, targetIndex, back) {
  const target = solution[targetIndex];
  for (let backOff = back; backOff >= 3; backOff--) {
    const p = solution[targetIndex - backOff];
    if (p && Math.abs(p.x - target.x) <= 9 && Math.abs(p.y - target.y) <= 4) return targetIndex - backOff;
  }
  return Math.max(0, targetIndex - back);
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

function poseSentinel(world, tile, alert = true) {
  const sen = world.sentinels[0];
  if (!sen) return;
  sen.x = tile.x; sen.y = tile.y; sen.px = tile.x; sen.py = tile.y;
  sen.tx = null; sen.ty = null; sen.alert = alert; sen.phase = 1.2;
  revealAround(world, tile.x, tile.y, 2.4);
}
function poseRun(world, heroIndex, solution) {
  world.trail = solution.slice(Math.max(0, heroIndex - 26), heroIndex + 1).map((q) => ({ ...q }));
  world.hearts = 3; world.stamina = 0.72;
  world.gemsGot = Math.min(9, world.level.gems.length - 3);
  world.level.gems.slice(0, world.gemsGot).forEach((g) => { g.taken = true; });
  for (const g of world.level.gems) if (!g.taken) revealAround(world, g.x, g.y, 1.6);
}

export function stageShot(world, name) {
  world.shotMode = true;
  world.time = 2.6;
  const { solution } = (() => { startDepth(world, 3); return world.level; })();

  if (name === 'cover') {
    // Mid-run Depth 3, second sluice ahead: chart ~60% inked, first gate open
    // behind, brass key in hand, dashed ink route drawn to the barred gate,
    // exit star already charted.
    const gate = world.level.gates[1];
    world.level.gates[0].open = true;
    const gateIndex = solution.findIndex((p) => p.x === gate.x && p.y === gate.y);
    revealAlong(world, solution.slice(0, gateIndex + 1), 3.0);
    revealAround(world, world.level.exit.x, world.level.exit.y, 2.2);
    for (const key of world.level.keys) revealAround(world, key.x, key.y, 2.2);
    for (const frag of world.level.fragments) revealAround(world, frag.x, frag.y, 1.8);
    const heroIndex = approachTile(solution, gateIndex, 7);
    placeHero(world, solution[heroIndex]);
    world.hero.facing = solution[heroIndex + 1].x >= solution[heroIndex].x ? 1 : -1;
    world.keysHeld = 1;
    world.level.keys.forEach((k) => { k.taken = true; });
    world.fragmentsGot = 4;
    world.level.fragments.slice(0, 4).forEach((f) => { f.taken = true; });
    world.score = 2750;
    world.moves = 154;
    world.tideLeft = 82.4;
    world.elapsed = world.level.cfg.tide - world.tideLeft;
    world.route = findInkRoute(world, gate);
    world.waypoint = { x: gate.x, y: gate.y };
    poseRun(world, heroIndex, solution);
    poseSentinel(world, solution[Math.max(0, heroIndex - 3)]);
    world.danger = 3;
    world.floaters = [{ text: '+175  COMBO x4', x: world.hero.x + 0.5, y: world.hero.y - 0.5, t: 0.2, colour: '#ff8fab' }];
    world.message = 'Golden key in hand — sentinel behind you. Follow the route!';
    world.messageT = 99;
    seedParticles(world, world.hero.x + 0.5, world.hero.y + 0.8, ['#bfeaf2', '#7ee8f7'], 12);
  } else if (name === 'gate') {
    // The sluice has just burst open and every current reversed.
    const gate = world.level.gates[0];
    const gateIndex = solution.findIndex((p) => p.x === gate.x && p.y === gate.y);
    revealAlong(world, solution.slice(0, gateIndex + 14), 3.0);
    revealAround(world, world.level.exit.x, world.level.exit.y, 2.2);
    gate.open = true;
    for (const c of world.level.currents.values()) { c.dx = -c.dx; c.dy = -c.dy; }
    world.currentsReversed = true;
    placeHero(world, gate);
    world.hero.facing = 1;
    world.keysHeld = 0;
    world.level.keys[0].taken = true;
    world.fragmentsGot = 3;
    world.level.fragments.slice(0, 3).forEach((f) => { f.taken = true; });
    world.score = 1900;
    world.moves = 141;
    world.tideLeft = 98.6;
    world.elapsed = world.level.cfg.tide - world.tideLeft;
    const beyond = solution[Math.min(solution.length - 1, gateIndex + 11)];
    world.route = findInkRoute(world, beyond);
    world.waypoint = { ...beyond };
    poseRun(world, gateIndex, solution);
    poseSentinel(world, solution[Math.max(0, gateIndex - 5)]);
    world.danger = 5;
    world.banner = { text: 'GATE OPEN — RIVER REVERSED!', sub: 'Every river arrow now runs the other way. Run!', t: 0.6 };
    world.message = '';
    world.messageT = 0;
    seedParticles(world, gate.x + 0.5, gate.y + 0.5, ['#9fe8f2', '#ffd34d', '#ffffff'], 34);
  } else if (name === 'flare') {
    // Depth 4 ink-burst: fresh corridors blazing onto the chart, a fragment
    // just claimed, and the tide surge warning burning magenta.
    startDepth(world, 4);
    const sol4 = world.level.solution;
    const anchor = sol4[Math.floor(sol4.length * 0.66)];
    const frag = world.level.fragments
      .slice()
      .sort((a, b) => (Math.abs(a.x - anchor.x) + Math.abs(a.y - anchor.y)) - (Math.abs(b.x - anchor.x) + Math.abs(b.y - anchor.y)))[0];
    revealAlong(world, sol4.slice(0, Math.floor(sol4.length * 0.7)), 2.9);
    world.level.gates[0].open = true;
    placeHero(world, frag);
    revealAround(world, frag.x, frag.y, 6.2);
    world.fragmentsGot = 5;
    world.level.fragments.slice(0, 4).forEach((f) => { f.taken = true; });
    frag.taken = true;
    world.keysHeld = 1;
    world.level.keys.forEach((k) => { k.taken = true; });
    world.flares = 2;
    world.score = 4100;
    world.moves = 214;
    world.tideLeft = 18.4;
    world.elapsed = world.level.cfg.tide - world.tideLeft;
    world.flareRing = { x: frag.x + 0.5, y: frag.y + 0.5, t: 0.42 };
    poseRun(world, Math.floor(sol4.length * 0.66), sol4);
    poseSentinel(world, sol4[Math.max(0, Math.floor(sol4.length * 0.66) - 4)]);
    world.danger = 4; world.hearts = 2; world.stamina = 0.3;
    world.floaters = [{ text: '+1 SUN RELIC · +250', x: frag.x + 0.5, y: frag.y - 0.35, t: 0.25, colour: '#35d3e8' }];
    world.banner = { text: '⚠ 18 SECONDS LEFT!', sub: 'Lantern flare fired — fresh corridors on the map. Sprint for EXIT!', t: 0.6 };
    world.message = '';
    world.messageT = 0;
    seedParticles(world, frag.x + 0.5, frag.y + 0.5, ['#35d3e8', '#ffffff', '#ffd34d'], 30);
  } else if (name === 'complete') {
    // Atlas complete: Depth 5 fully inked on the chart, hero at the door.
    startDepth(world, 5);
    const { maze } = world.level;
    for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) world.explored.add(idx(maze, x, y));
    world.level.gates.forEach((g) => { g.open = true; });
    world.level.keys.forEach((k) => { k.taken = true; });
    world.fragmentsGot = 7;
    world.level.fragments.slice(0, 7).forEach((f) => { f.taken = true; });
    placeHero(world, world.level.exit);
    world.hero.facing = -1;
    world.moves = 231;
    world.tideLeft = 64.2;
    world.elapsed = 118.4;
    world.score = 8450;
    world.totalTime = 412.6;
    world.totalMoves = 812;
    world.totalFragments = 22;
    world.hearts = 3;
    world.gemsGot = 17;
    world.level.gems.slice(0, 17).forEach((g) => { g.taken = true; });
    world.trail = world.level.solution.slice(-30).map((q) => ({ ...q }));
    completeDepth(world); // sets phase 'atlas' + lastDepthResult from staged numbers
    world.message = '';
    world.messageT = 0;
    seedParticles(world, world.hero.x + 0.5, world.hero.y + 0.5, ['#ffd34d', '#ffffff', '#35d3e8'], 36);
  }
  world.phase = name === 'complete' ? 'atlas' : 'play';
  return world;
}
