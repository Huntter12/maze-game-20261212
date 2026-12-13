// World state and rules: running movement with glide and sprint stamina,
// keys and barred gates, conveyors that shove, oil that slows, scan pulses,
// the countdown, BFS patrol bots with hearts and knockback, charge-cell
// combos, scoring against par, three stars, level progression — and the
// ROTATING PLATES: whole square sections of the maze turn 90 degrees on a
// countdown, or the instant the player presses SPACE. Corridors, keys,
// cores, cells, conveyors, bots and the robot itself ride the plate round;
// the route you planned is suddenly a different route. That is the game.

import { floodDistances, generateDepth, idx, isFloor, shortestPath } from './maze-gen.js';
import { revealAround } from './chart-map.js';
import { clearRoute } from './route-ink.js';
import { sfx } from './audio.js';

export const VIEW = { w: 1280, h: 480, hudH: 56, cell: 40 };
export const PLAY = { x: 14, y: 66, w: 884, h: 400 };
export const PANEL = { x: 910, y: 66, w: 356, h: 400 };

export function createWorld(seed = 20261212) {
  const world = {
    seed,
    phase: 'title', // title | play | paused | level-complete | champion | failed
    depth: 1,
    unlocked: 1,
    level: null,
    explored: new Set(),
    hero: { x: 1, y: 1, px: 1, py: 1, tx: null, ty: null, facing: 1, walkPhase: 0, bumpT: 0, bumpDx: 0, bumpDy: 0 },
    keysHeld: 0,
    coresGot: 0,
    scans: 3,
    moves: 0,
    timeLeft: 0,
    elapsed: 0,
    score: 0,
    totalTime: 0,
    totalMoves: 0,
    totalCores: 0,
    route: null,
    waypoint: null,
    held: [],
    particles: [],
    floaters: [],
    banner: null,
    message: '',
    messageT: 0,
    scanRing: null,
    shake: 0,
    surgeWarned: false,
    time: 0,
    shotMode: false,
    lastDepthResult: null,
    hearts: 3, gemsGot: 0, stamina: 1, sprinting: false,
    bots: [], trail: [], invulnT: 0, danger: 99, combo: 0, comboT: 0,
    rotateIn: 18, rotateCooldown: 0, rotateAnim: 0, rotations: 0, warnSec: 99,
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
  world.coresGot = 0;
  world.scans = 3;
  world.moves = 0;
  world.timeLeft = cfg.clock;
  world.elapsed = 0;
  world.route = null;
  world.waypoint = null;
  world.particles = [];
  world.floaters = [];
  world.banner = null;
  world.scanRing = null;
  world.shake = 0;
  world.surgeWarned = false;
  world.hearts = 3; world.gemsGot = 0; world.stamina = 1; world.sprinting = false;
  world.trail = [{ x: start.x, y: start.y }]; world.invulnT = 0; world.danger = 99;
  world.combo = 0; world.comboT = 0;
  world.rotateIn = cfg.rotateEvery; world.rotateCooldown = 0; world.rotateAnim = 0; world.rotations = 0; world.warnSec = 99;
  world.bots = world.level.botSpawns.map((sp, i) => ({
    x: sp.x, y: sp.y, px: sp.x, py: sp.y, tx: null, ty: null,
    home: { ...sp }, speed: 2.5 + depth * 0.28 + i * 0.22, phase: i * 1.7, alert: false,
  }));
  world.message = `Level ${depth}: ${cfg.name}. Plates turn every ${cfg.rotateEvery}s — SPACE turns them NOW. Reach EXIT!`;
  world.messageT = 5;
  revealAround(world, start.x, start.y, 3.2);
  if (!opts.keepPhase) world.phase = 'play';
}

export function gateAt(world, x, y) {
  return world.level.gates.find((g) => g.x === x && g.y === y) || null;
}

export function heroSpeed(world) {
  const i = idx(world.level.maze, world.hero.x, world.hero.y);
  const base = world.level.oil.has(i) ? 2.6 : 6.2; // tiles per second; oil drags
  return world.sprinting && world.stamina > 0.02 ? base * 1.55 : base;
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
      world.message = 'LOCKED GATE — it wants a golden key. Search the dead ends!';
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
  showBanner(world, 'GATE OPEN!', 'Through! Watch the plate countdown — SPACE turns the maze.');
  splash(world, gate.x + 0.5, gate.y + 0.5, 42, '#7ee8f7');
  splash(world, gate.x + 0.5, gate.y + 0.5, 18, '#ffd34d');
  revealAround(world, gate.x, gate.y, 3.4);
  sfx.gate();
}

export function fireScan(world) {
  if (world.phase !== 'play' || world.scans <= 0) {
    if (world.scans <= 0) { world.message = 'No scan pulses left this level.'; world.messageT = 2.2; }
    return false;
  }
  world.scans--;
  const newly = revealAround(world, world.hero.x, world.hero.y, 6.2);
  world.scanRing = { x: world.hero.x + 0.5, y: world.hero.y + 0.5, t: 0 };
  world.message = `Scan pulse! ${newly} tiles revealed on the map.`;
  world.messageT = 2.6;
  splash(world, world.hero.x + 0.5, world.hero.y + 0.5, 30, '#35d3e8');
  sfx.scan();
  return true;
}


// ---- THE ROTATING PLATES -------------------------------------------------
// Every plate turns 90 degrees clockwise, all at once: tiles, explored map,
// oil, conveyors (with their belt directions), keys, cores, charge cells,
// patrol bots and the robot itself ride round together, so anything standing
// on a floor tile still stands on that same floor tile afterwards. The
// planned route is void — replan. Four turns restore the carved maze, so a
// plate can delay you but never trap you: SPACE turns them on demand
// (2.5 s cooldown), and the countdown turns them whether you like it or not.
export function rotatePlates(world, manual = false) {
  if (world.phase !== 'play') return false;
  if (manual && world.rotateCooldown > 0) return false;
  const { maze, plates } = world.level;
  const rot = (plate, x, y) => ({
    x: plate.x + (plate.size - 1 - (y - plate.y)),
    y: plate.y + (x - plate.x),
  });
  const inside = (plate, x, y) =>
    x >= plate.x && x < plate.x + plate.size && y >= plate.y && y < plate.y + plate.size;

  for (const plate of plates) {
    // Tiles + explored flags rotate as one rigid section.
    const oldTiles = [], oldSeen = [];
    for (let y = 0; y < plate.size; y++) for (let x = 0; x < plate.size; x++) {
      const i = idx(maze, plate.x + x, plate.y + y);
      oldTiles.push(maze.tiles[i]);
      oldSeen.push(world.explored.has(i));
    }
    for (let y = 0; y < plate.size; y++) for (let x = 0; x < plate.size; x++) {
      const to = rot(plate, plate.x + x, plate.y + y);
      const ti = idx(maze, to.x, to.y);
      maze.tiles[ti] = oldTiles[y * plate.size + x];
      if (oldSeen[y * plate.size + x]) world.explored.add(ti); else world.explored.delete(ti);
    }
    // Oil slicks.
    const oilIn = [...world.level.oil].filter((i) => inside(plate, i % maze.w, Math.floor(i / maze.w)));
    for (const i of oilIn) world.level.oil.delete(i);
    for (const i of oilIn) {
      const to = rot(plate, i % maze.w, Math.floor(i / maze.w));
      world.level.oil.add(idx(maze, to.x, to.y));
    }
    // Conveyors: position and belt direction both turn.
    const beltsIn = [...world.level.conveyors.values()].filter((c) => inside(plate, c.x, c.y));
    for (const c of beltsIn) world.level.conveyors.delete(idx(maze, c.x, c.y));
    for (const c of beltsIn) {
      const to = rot(plate, c.x, c.y);
      const nd = { dx: -c.dy, dy: c.dx };
      world.level.conveyors.set(idx(maze, to.x, to.y), { x: to.x, y: to.y, ...nd });
    }
    // Pickups ride round.
    for (const item of [...world.level.keys, ...world.level.cores, ...world.level.gems]) {
      if (inside(plate, item.x, item.y)) Object.assign(item, rot(plate, item.x, item.y));
    }
    // The robot and the patrol bots ride round; glides cancel cleanly.
    const riders = [world.hero, ...world.bots];
    for (const r of riders) {
      if (inside(plate, r.x, r.y)) {
        const to = rot(plate, r.x, r.y);
        r.x = to.x; r.y = to.y; r.px = to.x; r.py = to.y; r.tx = null; r.ty = null;
      }
      if (r.home && inside(plate, r.home.x, r.home.y)) r.home = rot(plate, r.home.x, r.home.y);
    }
    for (const p of world.trail) {
      if (inside(plate, p.x, p.y)) Object.assign(p, rot(plate, p.x, p.y));
    }
    plate.turns = (plate.turns + 1) % 4;
    const cx = plate.x + plate.size / 2, cy = plate.y + plate.size / 2;
    addFloater(world, '⟳ PLATE TURNED 90°', cx, cy - plate.size / 2 - 0.4, '#7c5cff');
    splash(world, cx, cy, 26, '#b9a5ff');
  }
  clearRoute(world);
  world.rotations++;
  world.rotateAnim = 0.55;
  world.shake = Math.max(world.shake, 0.3);
  world.rotateIn = world.level.cfg.rotateEvery;
  world.warnSec = 99;
  if (manual) world.rotateCooldown = 2.5;
  world.message = manual
    ? 'You turned the plates — new corridors, new route. Go!'
    : 'The plates turned on their own — the maze just rearranged!';
  world.messageT = 3;
  revealAround(world, world.hero.x, world.hero.y, 3.2);
  sfx.rotate();
  return true;
}

function enterTile(world, prevX, prevY) {
  const hero = world.hero;
  const { maze, exit, keys, cores, oil, conveyors } = world.level;
  world.moves++;
  world.trail.push({ x: hero.x, y: hero.y });
  if (world.trail.length > 90) world.trail.shift();
  revealAround(world, hero.x, hero.y, 3.2);
  splash(world, hero.x + 0.5, hero.y + 0.85, 5, '#bfeaf2');
  sfx.step();

  for (const key of keys) {
    if (!key.taken && key.x === hero.x && key.y === hero.y) {
      key.taken = true;
      world.keysHeld++;
      addFloater(world, '★ KEY!', hero.x + 0.5, hero.y - 0.2, '#ffd34d');
      world.message = 'Key in hand — click the locked gate to draw your route!';
      world.messageT = 3.2;
      splash(world, hero.x + 0.5, hero.y + 0.5, 22, '#ffd34d');
      sfx.key();
    }
  }
  for (const frag of cores) {
    if (!frag.taken && frag.x === hero.x && frag.y === hero.y) {
      frag.taken = true;
      world.coresGot++;
      world.score += 250;
      addFloater(world, '+1 POWER CORE · +250', hero.x + 0.5, hero.y - 0.2, '#35d3e8');
      splash(world, hero.x + 0.5, hero.y + 0.5, 20, '#35d3e8');
      sfx.core();
    }
  }
  for (const gem of world.level.gems) {
    if (!gem.taken && gem.x === hero.x && gem.y === hero.y) {
      gem.taken = true;
      world.gemsGot++;
      world.combo = world.comboT > 0 ? world.combo + 1 : 1;
      world.comboT = 4;
      const pts = 100 + (world.combo - 1) * 25;
      world.score += pts;
      addFloater(world, world.combo > 1 ? `+${pts}  COMBO x${world.combo}` : `+${pts}`, hero.x + 0.5, hero.y - 0.25, '#ff8fab');
      splash(world, hero.x + 0.5, hero.y + 0.5, 14, '#ff8fab');
      sfx.gem();
    }
  }
  if (oil.has(idx(maze, hero.x, hero.y))) {
    world.message = 'Oil slick — your wheels drag while the clock runs.';
    world.messageT = 2.6;
    sfx.oil();
  }
  if (hero.x === exit.x && hero.y === exit.y) {
    completeDepth(world);
    return;
  }
  // A conveyor shoves the robot one more tile, never straight back the way
  // they came, and never through a wall or a shut gate.
  const belt = conveyors.get(idx(maze, hero.x, hero.y));
  if (!belt) hero.pushedByBelt = 0;
  if (belt && world.phase === 'play' && (hero.pushedByBelt || 0) < 4) {
    const nx = hero.x + belt.dx, ny = hero.y + belt.dy;
    const gate = gateAt(world, nx, ny);
    if (isFloor(maze, nx, ny) && !(nx === prevX && ny === prevY) && (!gate || gate.open)) {
      hero.tx = nx; hero.ty = ny;
      hero.pushedByBelt = (hero.pushedByBelt || 0) + 1;
      addFloater(world, 'CONVEYOR!', hero.x + 0.5, hero.y - 0.3, '#35d3e8');
      sfx.belt();
    }
  }
}

export function depthScore(world) {
  return 1000 + world.coresGot * 250 + Math.round(world.timeLeft) * 10 - world.moves * 2;
}

export function completeDepth(world) {
  const gained = depthScore(world);
  world.score += 1000 + Math.round(world.timeLeft) * 10 - world.moves * 2;
  world.totalTime += world.elapsed;
  world.totalMoves += world.moves;
  world.totalCores += world.coresGot;
  world.unlocked = Math.min(5, Math.max(world.unlocked, world.depth + 1));
  world.lastDepthResult = {
    depth: world.depth,
    time: world.elapsed,
    moves: world.moves,
    cores: world.coresGot,
    coresTotal: world.level.cores.length,
    gained,
    parTime: world.level.parTime,
    parMoves: world.level.parMoves,
    beatPar: world.elapsed <= world.level.parTime && world.moves <= world.level.parMoves,
    gems: world.gemsGot, gemsTotal: world.level.gems.length, hearts: world.hearts,
    stars: 1 + (world.elapsed <= world.level.parTime ? 1 : 0)
      + (world.gemsGot >= Math.ceil(world.level.gems.length * 0.6) && world.hearts >= 2 ? 1 : 0),
  };
  clearRoute(world);
  splash(world, world.hero.x + 0.5, world.hero.y + 0.5, 60, '#ffd34d');
  world.phase = world.depth >= 5 ? 'champion' : 'level-complete';
  sfx.win();
}

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.banner) { world.banner.t += dt; if (world.banner.t > 3.4) world.banner = null; }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt);
  if (world.scanRing) { world.scanRing.t += dt; if (world.scanRing.t > 1.1) world.scanRing = null; }
  for (const p of world.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 3.2 * dt;
  }
  world.particles = world.particles.filter((p) => p.t < p.life);
  for (const f of world.floaters) f.t += dt;
  world.floaters = world.floaters.filter((f) => f.t < 1.9);
  if (world.hero.bumpT > 0) world.hero.bumpT -= dt;
  if (world.rotateAnim > 0) world.rotateAnim = Math.max(0, world.rotateAnim - dt);

  if (world.phase !== 'play') return;

  world.elapsed += dt;
  world.timeLeft -= dt;
  // The plate countdown: warn at 3-2-1, then the maze turns itself.
  if (world.rotateCooldown > 0) world.rotateCooldown -= dt;
  world.rotateIn -= dt;
  const warn = Math.ceil(world.rotateIn);
  if (warn <= 3 && warn >= 1 && warn !== world.warnSec) {
    world.warnSec = warn;
    sfx.warn();
  }
  if (world.rotateIn <= 0) rotatePlates(world, false);
  if (world.invulnT > 0) world.invulnT -= dt;
  if (world.comboT > 0) { world.comboT -= dt; if (world.comboT <= 0) world.combo = 0; }
  world.sprinting = !!world.shiftHeld && world.hero.tx !== null && world.stamina > 0.02;
  world.stamina = Math.max(0, Math.min(1, world.stamina + (world.sprinting ? -dt * 0.42 : dt * 0.3)));
  updateBots(world, dt);
  if (world.timeLeft <= 20 && !world.surgeWarned) {
    world.surgeWarned = true;
    showBanner(world, '⚠ 20 SECONDS LEFT!', 'EXIT is closing — sprint with SHIFT, or turn a plate with SPACE');
    world.shake = Math.max(world.shake, 0.35);
    sfx.surge();
  }
  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    world.phase = 'failed';
    clearRoute(world);
    sfx.lose();
    return;
  }

  const hero = world.hero;
  if (hero.tx === null) {
    // Plotted route first: drive the dashed line until it ends or a key cancels.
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

// Patrol bots hunt by real BFS pathfinding through the maze. Inside
// 9 tiles they chase the hero (never through a shut gate); farther away
// they patrol toward a wandering waypoint. A touch costs a heart and
// knocks the robot back along the trail; three hearts, then the level ends.
function updateBots(world, dt) {
  const { maze } = world.level;
  const blocked = new Set(world.level.gates.filter((g) => !g.open).map((g) => idx(maze, g.x, g.y)));
  const distToHero = floodDistances(maze, { x: world.hero.x, y: world.hero.y }, blocked);
  world.danger = 99;
  for (const bot of world.bots) {
    const d = distToHero[idx(maze, bot.x, bot.y)];
    if (d >= 0) world.danger = Math.min(world.danger, d);
    bot.alert = d >= 0 && d <= 9;
    if (bot.tx === null) {
      let next = null;
      if (bot.alert && d > 0) {
        const path = shortestPath(maze, { x: bot.x, y: bot.y }, { x: world.hero.x, y: world.hero.y }, blocked);
        if (path && path.length > 1) next = path[1];
      } else {
        // Patrol: drift toward home's far side, reversing at dead ends.
        const opts = [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]
          .map((v) => ({ x: bot.x + v.x, y: bot.y + v.y }))
          .filter((q) => isFloor(maze, q.x, q.y) && !blocked.has(idx(maze, q.x, q.y))
            && !(q.x === bot.prevX && q.y === bot.prevY));
        if (opts.length) next = opts[Math.floor(world.time * 0.7 + bot.phase * 3) % opts.length];
        else if (bot.prevX !== undefined) next = { x: bot.prevX, y: bot.prevY };
      }
      if (next) { bot.prevX = bot.x; bot.prevY = bot.y; bot.tx = next.x; bot.ty = next.y; }
    }
    if (bot.tx !== null) {
      const sp = bot.alert ? bot.speed : bot.speed * 0.55;
      const dx = bot.tx - bot.px, dy = bot.ty - bot.py;
      const dist = Math.hypot(dx, dy), step = sp * dt;
      bot.phase += dt * sp * 1.6;
      if (step >= dist) { bot.x = bot.tx; bot.y = bot.ty; bot.px = bot.x; bot.py = bot.y; bot.tx = null; bot.ty = null; }
      else { bot.px += (dx / dist) * step; bot.py += (dy / dist) * step; }
    }
    // Catch check on smooth positions.
    if (world.invulnT <= 0 && world.phase === 'play'
        && Math.hypot(bot.px - world.hero.px, bot.py - world.hero.py) < 0.55) {
      world.hearts--;
      world.invulnT = 2.2;
      world.shake = 0.8;
      world.combo = 0; world.comboT = 0;
      splash(world, world.hero.x + 0.5, world.hero.y + 0.5, 36, '#ff3d71');
      sfx.hurt();
      if (world.hearts <= 0) {
        world.phase = 'failed';
        clearRoute(world);
        sfx.lose();
        return;
      }
      addFloater(world, `CAUGHT! ${world.hearts} ♥ LEFT`, world.hero.x + 0.5, world.hero.y - 0.4, '#ff3d71');
      showBanner(world, 'PATROL BOT CAUGHT YOU!', `${world.hearts} hearts left — sprint away, or rotate the plate under it`);
      // Knockback: hero reappears 6 trail steps back, bot returns home.
      const back = world.trail[Math.max(0, world.trail.length - 7)] || world.level.start;
      world.hero.x = back.x; world.hero.y = back.y;
      world.hero.px = back.x; world.hero.py = back.y;
      world.hero.tx = null; world.hero.ty = null;
      clearRoute(world);
      bot.x = bot.home.x; bot.y = bot.home.y; bot.px = bot.x; bot.py = bot.y; bot.tx = null; bot.ty = null;
    }
  }
}

export function formatClock(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest.toFixed(1).padStart(4, '0')}`;
}
