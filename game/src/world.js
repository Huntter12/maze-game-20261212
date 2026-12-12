// World state and rules: wading movement with glide, brass keys and sluice
// gates, currents that shove, silt that slows, ink-burst flares, the tide
// timer that drowns a slow run, scoring against par, and depth progression.

import { generateDepth, idx, isFloor } from './maze-gen.js';
import { revealAround } from './chart-map.js';
import { clearRoute } from './route-ink.js';
import { sfx } from './audio.js';

export const VIEW = { w: 1280, h: 480, hudH: 56, cell: 40 };
export const PLAY = { x: 14, y: 66, w: 884, h: 400 };
export const PANEL = { x: 910, y: 66, w: 356, h: 400 };

export function createWorld(seed = 20261212) {
  const world = {
    seed,
    phase: 'title', // title | play | paused | depth-complete | atlas | drowned
    depth: 1,
    unlocked: 1,
    level: null,
    explored: new Set(),
    hero: { x: 1, y: 1, px: 1, py: 1, tx: null, ty: null, facing: 1, walkPhase: 0, bumpT: 0, bumpDx: 0, bumpDy: 0 },
    keysHeld: 0,
    fragmentsGot: 0,
    flares: 3,
    moves: 0,
    tideLeft: 0,
    elapsed: 0,
    score: 0,
    totalTime: 0,
    totalMoves: 0,
    totalFragments: 0,
    route: null,
    waypoint: null,
    held: [],
    particles: [],
    floaters: [],
    banner: null,
    message: '',
    messageT: 0,
    flareRing: null,
    shake: 0,
    surgeWarned: false,
    time: 0,
    shotMode: false,
    lastDepthResult: null,
    currentsReversed: false,
  };
  startDepth(world, 1, { keepPhase: true });
  return world;
}

export function startDepth(world, depth, opts = {}) {
  world.depth = depth;
  world.level = generateDepth(depth, world.seed);
  world.explored = new Set();
  const { start, cfg } = world.level;
  world.hero = { x: start.x, y: start.y, px: start.x, py: start.y, tx: null, ty: null, facing: 1, walkPhase: 0, bumpT: 0, bumpDx: 0, bumpDy: 0 };
  world.keysHeld = 0;
  world.fragmentsGot = 0;
  world.flares = 3;
  world.moves = 0;
  world.tideLeft = cfg.tide;
  world.elapsed = 0;
  world.route = null;
  world.waypoint = null;
  world.particles = [];
  world.floaters = [];
  world.banner = null;
  world.flareRing = null;
  world.shake = 0;
  world.surgeWarned = false;
  world.currentsReversed = false;
  world.message = `Depth ${depth}: ${cfg.name}. Find a brass key, open the sluice, reach the Astrolabe Door.`;
  world.messageT = 5;
  revealAround(world, start.x, start.y, 3.2);
  if (!opts.keepPhase) world.phase = 'play';
}

export function gateAt(world, x, y) {
  return world.level.gates.find((g) => g.x === x && g.y === y) || null;
}

export function heroSpeed(world) {
  const i = idx(world.level.maze, world.hero.x, world.hero.y);
  return world.level.silt.has(i) ? 2.6 : 6.2; // tiles per second; silt drags
}

function splash(world, x, y, n, colour) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 0.4 + Math.random() * 1.4;
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.8,
      t: 0, life: 0.45 + Math.random() * 0.4, colour, r: 0.05 + Math.random() * 0.07,
    });
  }
}

export function addFloater(world, text, x, y, colour = '#ffd34d') {
  world.floaters.push({ text, x, y, t: 0, colour });
}

export function showBanner(world, text, sub = '') {
  world.banner = { text, sub, t: 0 };
}

// Try to step the hero one tile. Returns true when a glide begins.
export function tryStep(world, dx, dy) {
  const hero = world.hero;
  if (hero.tx !== null) return false;
  const nx = hero.x + dx, ny = hero.y + dy;
  if (dx !== 0) hero.facing = dx;
  if (!isFloor(world.level.maze, nx, ny)) {
    hero.bumpT = 0.16; hero.bumpDx = dx; hero.bumpDy = dy;
    sfx.bump();
    return false;
  }
  const gate = gateAt(world, nx, ny);
  if (gate && !gate.open) {
    if (world.keysHeld > 0) {
      openGate(world, gate);
    } else {
      hero.bumpT = 0.16; hero.bumpDx = dx; hero.bumpDy = dy;
      world.message = 'A barred sluice gate. It wants a brass key — chart the dead ends.';
      world.messageT = 3;
      sfx.bump();
      return false;
    }
  }
  hero.tx = nx; hero.ty = ny;
  return true;
}

export function openGate(world, gate) {
  gate.open = true;
  world.keysHeld--;
  world.shake = 0.55;
  // Opening a sluice reverses every current in the depth: shortcuts become
  // headwinds and the way back changes under your boots.
  for (const c of world.level.currents.values()) { c.dx = -c.dx; c.dy = -c.dy; }
  world.currentsReversed = !world.currentsReversed;
  showBanner(world, 'SLUICE OPEN — CURRENT REVERSED', 'Every current arrow in this depth now runs the other way');
  splash(world, gate.x + 0.5, gate.y + 0.5, 42, '#9fe8f2');
  splash(world, gate.x + 0.5, gate.y + 0.5, 18, '#ffd34d');
  revealAround(world, gate.x, gate.y, 3.4);
  sfx.gate();
}

export function fireFlare(world) {
  if (world.phase !== 'play' || world.flares <= 0) {
    if (world.flares <= 0) { world.message = 'No ink-burst flares left this depth.'; world.messageT = 2.2; }
    return false;
  }
  world.flares--;
  const newly = revealAround(world, world.hero.x, world.hero.y, 6.2);
  world.flareRing = { x: world.hero.x + 0.5, y: world.hero.y + 0.5, t: 0 };
  world.message = `Ink-burst! ${newly} tiles inked onto the chart.`;
  world.messageT = 2.6;
  splash(world, world.hero.x + 0.5, world.hero.y + 0.5, 30, '#35d3e8');
  sfx.flare();
  return true;
}

function enterTile(world, prevX, prevY) {
  const hero = world.hero;
  const { maze, exit, keys, fragments, silt, currents } = world.level;
  world.moves++;
  revealAround(world, hero.x, hero.y, 3.2);
  splash(world, hero.x + 0.5, hero.y + 0.85, 5, '#bfeaf2');
  sfx.step();

  for (const key of keys) {
    if (!key.taken && key.x === hero.x && key.y === hero.y) {
      key.taken = true;
      world.keysHeld++;
      addFloater(world, '+1 BRASS SLUICE KEY', hero.x + 0.5, hero.y - 0.2, '#ffd34d');
      world.message = 'Brass sluice key in hand. Chart a route to the barred gate.';
      world.messageT = 3.2;
      splash(world, hero.x + 0.5, hero.y + 0.5, 22, '#ffd34d');
      sfx.key();
    }
  }
  for (const frag of fragments) {
    if (!frag.taken && frag.x === hero.x && frag.y === hero.y) {
      frag.taken = true;
      world.fragmentsGot++;
      world.score += 250;
      addFloater(world, '+1 CHART FRAGMENT · +250', hero.x + 0.5, hero.y - 0.2, '#35d3e8');
      splash(world, hero.x + 0.5, hero.y + 0.5, 20, '#35d3e8');
      sfx.fragment();
    }
  }
  if (silt.has(idx(maze, hero.x, hero.y))) {
    world.message = 'Silted dead end — the mud drags and the tide clock keeps running.';
    world.messageT = 2.6;
    sfx.silt();
  }
  if (hero.x === exit.x && hero.y === exit.y) {
    completeDepth(world);
    return;
  }
  // A current shoves the hero one more tile, never straight back the way
  // they came, and never through a wall or a shut gate.
  const current = currents.get(idx(maze, hero.x, hero.y));
  if (!current) hero.pushedByCurrent = 0;
  if (current && world.phase === 'play' && (hero.pushedByCurrent || 0) < 4) {
    const nx = hero.x + current.dx, ny = hero.y + current.dy;
    const gate = gateAt(world, nx, ny);
    if (isFloor(maze, nx, ny) && !(nx === prevX && ny === prevY) && (!gate || gate.open)) {
      hero.tx = nx; hero.ty = ny;
      hero.pushedByCurrent = (hero.pushedByCurrent || 0) + 1;
      addFloater(world, 'CURRENT!', hero.x + 0.5, hero.y - 0.3, '#35d3e8');
      sfx.current();
    }
  }
}

export function depthScore(world) {
  return 1000 + world.fragmentsGot * 250 + Math.round(world.tideLeft) * 10 - world.moves * 2;
}

export function completeDepth(world) {
  const gained = depthScore(world);
  world.score += 1000 + Math.round(world.tideLeft) * 10 - world.moves * 2;
  world.totalTime += world.elapsed;
  world.totalMoves += world.moves;
  world.totalFragments += world.fragmentsGot;
  world.unlocked = Math.min(5, Math.max(world.unlocked, world.depth + 1));
  world.lastDepthResult = {
    depth: world.depth,
    time: world.elapsed,
    moves: world.moves,
    fragments: world.fragmentsGot,
    fragmentsTotal: world.level.fragments.length,
    gained,
    parTime: world.level.parTime,
    parMoves: world.level.parMoves,
    beatPar: world.elapsed <= world.level.parTime && world.moves <= world.level.parMoves,
  };
  clearRoute(world);
  splash(world, world.hero.x + 0.5, world.hero.y + 0.5, 60, '#ffd34d');
  world.phase = world.depth >= 5 ? 'atlas' : 'depth-complete';
  sfx.win();
}

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.banner) { world.banner.t += dt; if (world.banner.t > 3.4) world.banner = null; }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.flareRing) { world.flareRing.t += dt; if (world.flareRing.t > 1.1) world.flareRing = null; }
  for (const p of world.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 3.2 * dt;
  }
  world.particles = world.particles.filter((p) => p.t < p.life);
  for (const f of world.floaters) f.t += dt;
  world.floaters = world.floaters.filter((f) => f.t < 1.9);
  if (world.hero.bumpT > 0) world.hero.bumpT -= dt;

  if (world.phase !== 'play') return;

  world.elapsed += dt;
  world.tideLeft -= dt;
  if (world.tideLeft <= 20 && !world.surgeWarned) {
    world.surgeWarned = true;
    showBanner(world, 'TIDE SURGE — 20 SECONDS', 'The archive is drowning. Reach the Astrolabe Door or press R');
    world.shake = Math.max(world.shake, 0.35);
    sfx.surge();
  }
  if (world.tideLeft <= 0) {
    world.tideLeft = 0;
    world.phase = 'drowned';
    clearRoute(world);
    sfx.lose();
    return;
  }

  const hero = world.hero;
  if (hero.tx === null) {
    // Ink route first: wade the charted line until it ends or a key cancels.
    if (world.route && world.route.length > 1) {
      const next = world.route[1];
      if (Math.abs(next.x - hero.x) + Math.abs(next.y - hero.y) === 1) {
        if (tryStep(world, next.x - hero.x, next.y - hero.y)) world.route.shift();
        else clearRoute(world);
      } else clearRoute(world);
      if (world.route && world.route.length <= 1) clearRoute(world);
    } else if (world.held.length) {
      const d = world.held[world.held.length - 1];
      tryStep(world, d.x, d.y);
    }
  }

  if (hero.tx !== null) {
    const speed = heroSpeed(world);
    const dx = hero.tx - hero.px, dy = hero.ty - hero.py;
    const dist = Math.hypot(dx, dy);
    const step = speed * dt;
    hero.walkPhase += dt * speed * 1.55;
    if (step >= dist) {
      const prevX = hero.x, prevY = hero.y;
      hero.x = hero.tx; hero.y = hero.ty;
      hero.px = hero.x; hero.py = hero.y;
      hero.tx = null; hero.ty = null;
      enterTile(world, prevX, prevY);
    } else {
      hero.px += (dx / dist) * step;
      hero.py += (dy / dist) * step;
      if (dx !== 0) hero.facing = Math.sign(dx);
    }
  } else {
    hero.walkPhase += dt * 1.6; // idle bob, quill ready
  }
}

export function formatClock(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest.toFixed(1).padStart(4, '0')}`;
}
