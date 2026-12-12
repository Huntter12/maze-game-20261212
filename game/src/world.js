// World state and rules: running movement with glide and sprint stamina,
// golden keys and barred gates, rivers that shove, mud that slows, lantern
// flares, the countdown, BFS stone sentinels with hearts and knockback,
// gem combos, scoring against par, three stars, and level progression.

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
    hearts: 3, gemsGot: 0, stamina: 1, sprinting: false,
    sentinels: [], trail: [], invulnT: 0, danger: 99, combo: 0, comboT: 0,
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
  world.hearts = 3; world.gemsGot = 0; world.stamina = 1; world.sprinting = false;
  world.trail = [{ x: start.x, y: start.y }]; world.invulnT = 0; world.danger = 99;
  world.combo = 0; world.comboT = 0;
  world.sentinels = world.level.sentinelSpawns.map((sp, i) => ({
    x: sp.x, y: sp.y, px: sp.x, py: sp.y, tx: null, ty: null,
    home: { ...sp }, speed: 2.5 + depth * 0.28 + i * 0.22, phase: i * 1.7, alert: false,
  }));
  world.message = `Level ${depth}: ${cfg.name}. Grab the key, dodge the sentinels, reach the Crown Gate!`;
  world.messageT = 5;
  revealAround(world, start.x, start.y, 3.2);
  if (!opts.keepPhase) world.phase = 'play';
}

export function gateAt(world, x, y) {
  return world.level.gates.find((g) => g.x === x && g.y === y) || null;
}

export function heroSpeed(world) {
  const i = idx(world.level.maze, world.hero.x, world.hero.y);
  const base = world.level.silt.has(i) ? 2.6 : 6.2; // tiles per second; mud drags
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
  // Opening a sluice reverses every current in the depth: shortcuts become
  // headwinds and the way back changes under your boots.
  for (const c of world.level.currents.values()) { c.dx = -c.dx; c.dy = -c.dy; }
  world.currentsReversed = !world.currentsReversed;
  showBanner(world, 'GATE OPEN — RIVER REVERSED!', 'Every river arrow now runs the other way. The sentinels heard that.');
  splash(world, gate.x + 0.5, gate.y + 0.5, 42, '#9fe8f2');
  splash(world, gate.x + 0.5, gate.y + 0.5, 18, '#ffd34d');
  revealAround(world, gate.x, gate.y, 3.4);
  sfx.gate();
}

export function fireFlare(world) {
  if (world.phase !== 'play' || world.flares <= 0) {
    if (world.flares <= 0) { world.message = 'No lantern flares left this level.'; world.messageT = 2.2; }
    return false;
  }
  world.flares--;
  const newly = revealAround(world, world.hero.x, world.hero.y, 6.2);
  world.flareRing = { x: world.hero.x + 0.5, y: world.hero.y + 0.5, t: 0 };
  world.message = `Lantern flare! ${newly} tiles revealed on the map.`;
  world.messageT = 2.6;
  splash(world, world.hero.x + 0.5, world.hero.y + 0.5, 30, '#35d3e8');
  sfx.flare();
  return true;
}

function enterTile(world, prevX, prevY) {
  const hero = world.hero;
  const { maze, exit, keys, fragments, silt, currents } = world.level;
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
      addFloater(world, '★ GOLDEN KEY!', hero.x + 0.5, hero.y - 0.2, '#ffd34d');
      world.message = 'Golden key in hand — click the locked gate to draw your route!';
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
      addFloater(world, '+1 SUN RELIC · +250', hero.x + 0.5, hero.y - 0.2, '#35d3e8');
      splash(world, hero.x + 0.5, hero.y + 0.5, 20, '#35d3e8');
      sfx.fragment();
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
  if (silt.has(idx(maze, hero.x, hero.y))) {
    world.message = 'Deep mud — it drags your boots while the clock runs.';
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
      addFloater(world, 'RIVER PUSH!', hero.x + 0.5, hero.y - 0.3, '#35d3e8');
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
    gems: world.gemsGot, gemsTotal: world.level.gems.length, hearts: world.hearts,
    stars: 1 + (world.elapsed <= world.level.parTime ? 1 : 0)
      + (world.gemsGot >= Math.ceil(world.level.gems.length * 0.6) && world.hearts >= 2 ? 1 : 0),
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
  if (world.invulnT > 0) world.invulnT -= dt;
  if (world.comboT > 0) { world.comboT -= dt; if (world.comboT <= 0) world.combo = 0; }
  world.sprinting = !!world.shiftHeld && world.hero.tx !== null && world.stamina > 0.02;
  world.stamina = Math.max(0, Math.min(1, world.stamina + (world.sprinting ? -dt * 0.42 : dt * 0.3)));
  updateSentinels(world, dt);
  if (world.tideLeft <= 20 && !world.surgeWarned) {
    world.surgeWarned = true;
    showBanner(world, '⚠ 20 SECONDS LEFT!', 'The Crown Gate is closing — sprint with SHIFT or press R');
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

// Stone sentinels hunt by real BFS pathfinding through the maze. Inside
// 9 tiles they chase the hero (never through a shut gate); farther away
// they patrol toward a wandering waypoint. A touch costs a heart and
// knocks the hero back along the trail; three hearts, then the level ends.
function updateSentinels(world, dt) {
  const { maze } = world.level;
  const blocked = new Set(world.level.gates.filter((g) => !g.open).map((g) => idx(maze, g.x, g.y)));
  const distToHero = floodDistances(maze, { x: world.hero.x, y: world.hero.y }, blocked);
  world.danger = 99;
  for (const sen of world.sentinels) {
    const d = distToHero[idx(maze, sen.x, sen.y)];
    if (d >= 0) world.danger = Math.min(world.danger, d);
    sen.alert = d >= 0 && d <= 9;
    if (sen.tx === null) {
      let next = null;
      if (sen.alert && d > 0) {
        const path = shortestPath(maze, { x: sen.x, y: sen.y }, { x: world.hero.x, y: world.hero.y }, blocked);
        if (path && path.length > 1) next = path[1];
      } else {
        // Patrol: drift toward home's far side, reversing at dead ends.
        const opts = [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}]
          .map((v) => ({ x: sen.x + v.x, y: sen.y + v.y }))
          .filter((q) => isFloor(maze, q.x, q.y) && !blocked.has(idx(maze, q.x, q.y))
            && !(q.x === sen.prevX && q.y === sen.prevY));
        if (opts.length) next = opts[Math.floor(world.time * 0.7 + sen.phase * 3) % opts.length];
        else if (sen.prevX !== undefined) next = { x: sen.prevX, y: sen.prevY };
      }
      if (next) { sen.prevX = sen.x; sen.prevY = sen.y; sen.tx = next.x; sen.ty = next.y; }
    }
    if (sen.tx !== null) {
      const sp = sen.alert ? sen.speed : sen.speed * 0.55;
      const dx = sen.tx - sen.px, dy = sen.ty - sen.py;
      const dist = Math.hypot(dx, dy), step = sp * dt;
      sen.phase += dt * sp * 1.6;
      if (step >= dist) { sen.x = sen.tx; sen.y = sen.ty; sen.px = sen.x; sen.py = sen.y; sen.tx = null; sen.ty = null; }
      else { sen.px += (dx / dist) * step; sen.py += (dy / dist) * step; }
    }
    // Catch check on smooth positions.
    if (world.invulnT <= 0 && world.phase === 'play'
        && Math.hypot(sen.px - world.hero.px, sen.py - world.hero.py) < 0.55) {
      world.hearts--;
      world.invulnT = 2.2;
      world.shake = 0.8;
      world.combo = 0; world.comboT = 0;
      splash(world, world.hero.x + 0.5, world.hero.y + 0.5, 36, '#ff3d71');
      sfx.hurt();
      if (world.hearts <= 0) {
        world.phase = 'drowned';
        clearRoute(world);
        sfx.lose();
        return;
      }
      addFloater(world, `CAUGHT! ${world.hearts} ♥ LEFT`, world.hero.x + 0.5, world.hero.y - 0.4, '#ff3d71');
      showBanner(world, 'SENTINEL CAUGHT YOU!', `${world.hearts} hearts left — sprint away with SHIFT`);
      // Knockback: hero reappears 6 trail steps back, sentinel returns home.
      const back = world.trail[Math.max(0, world.trail.length - 7)] || world.level.start;
      world.hero.x = back.x; world.hero.y = back.y;
      world.hero.px = back.x; world.hero.py = back.y;
      world.hero.tx = null; world.hero.ty = null;
      clearRoute(world);
      sen.x = sen.home.x; sen.y = sen.home.y; sen.px = sen.x; sen.py = sen.y; sen.tx = null; sen.ty = null;
    }
  }
}

export function formatClock(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return `${m}:${rest.toFixed(1).padStart(4, '0')}`;
}
