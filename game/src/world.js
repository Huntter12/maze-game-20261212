// FLOODRING world state and rules. The flood is the clock: water closes
// in from the outer shore ring by ring, so every detour is paid for in
// dry ground. Keys open the golden gate at the centre; eels hunt through
// the corridors; sonar (F) pings the route to the next key or the gate.

import { bfsPath, cellId, generateLevel, neighbours } from './polar-maze.js';
import { sfx } from './audio.js';

export const VIEW = { w: 1280, h: 480 };
export const DISC = { cx: 362, cy: 240, rOut: 224, rIn: 54 };
export const PANEL = { x: 636, y: 14, w: 630, h: 452 };

export function ringRadius(maze, r) {
  const th = (DISC.rOut - DISC.rIn) / maze.rings;
  return DISC.rIn + (r + 0.5) * th;
}
export function ringThickness(maze) {
  return (DISC.rOut - DISC.rIn) / maze.rings;
}
export function sectorAngle(maze, s) {
  return ((s + 0.5) / maze.sectors) * Math.PI * 2 - Math.PI / 2;
}
export function cellCenter(maze, r, s) {
  const rad = ringRadius(maze, r);
  const a = sectorAngle(maze, s);
  return { x: DISC.cx + Math.cos(a) * rad, y: DISC.cy + Math.sin(a) * rad };
}

export function createWorld(seed) {
  const world = {
    seed, depth: 1, phase: 'title', shotMode: false, time: 0,
    score: 0, totalMoves: 0, totalTime: 0, totalGems: 0, unlocked: 1,
    held: null, shiftHeld: false, message: '', messageT: 0, stars: 0,
    level: null, hero: null, eels: [], explored: new Set(), trail: [],
    hearts: 3, keysHeld: 0, gemsGot: 0, moves: 0, timeLeft: 0, timeTotal: 1,
    combo: 0, comboT: 0, stamina: 1, invulnT: 0, sonarT: 0, sonarCd: 0,
    sonarPath: [], route: [], floodWarnT: 0, gateOpen: false, shake: 0,
    ripples: [], failReason: '',
  };
  loadLevel(world, 1);
  return world;
}

function loadLevel(world, depth) {
  world.depth = depth;
  world.level = generateLevel(depth, world.seed);
  const { level } = world;
  const c = cellCenter(level.maze, level.start.r, level.start.s);
  world.hero = {
    r: level.start.r, s: level.start.s, x: c.x, y: c.y,
    tx: null, ty: null, tr: null, ts: null, face: -Math.PI / 2, moving: false,
  };
  world.eels = level.eelSpawns.map((sp) => {
    const p = cellCenter(level.maze, sp.r, sp.s);
    return { r: sp.r, s: sp.s, x: p.x, y: p.y, tx: null, ty: null, tr: null, ts: null, home: sp, wait: 0.6, moving: false };
  });
  world.explored = new Set([cellId(level.maze, level.start.r, level.start.s)]);
  world.trail = [{ r: level.start.r, s: level.start.s }];
  world.hearts = 3;
  world.keysHeld = 0;
  world.gemsGot = 0;
  world.moves = 0;
  world.combo = 0; world.comboT = 0;
  world.stamina = 1; world.invulnT = 0;
  world.sonarT = 0; world.sonarCd = 0; world.sonarPath = [];
  world.route = [];
  world.gateOpen = false;
  world.floodWarnT = 0;
  world.timeTotal = level.cfg.time;
  world.timeLeft = level.cfg.time;
  world.message = '';
  world.messageT = 0;
}

export function startDepth(world, depth) {
  loadLevel(world, depth);
  world.phase = 'play';
  world.message = depth === 1
    ? 'Dive to the centre — the flood is coming in!'
    : `Ring ${depth}: deeper water, hungrier eels.`;
  world.messageT = 3.2;
  sfx('start');
}

export function floodRadius(world) {
  const frac = 1 - Math.max(0, world.timeLeft) / world.timeTotal;
  return DISC.rOut + 6 - frac * (DISC.rOut + 6 - (DISC.rIn - 26));
}
export function heroInFlood(world) {
  const rad = ringRadius(world.level.maze, world.hero.r);
  return rad > floodRadius(world);
}

function say(world, text, secs = 2.4) {
  world.message = text;
  world.messageT = secs;
}

function enterCell(world, r, s) {
  const { level } = world;
  world.explored.add(cellId(level.maze, r, s));
  world.trail.push({ r, s });
  if (world.trail.length > 220) world.trail.shift();
  for (const key of level.keys) {
    if (!key.taken && key.r === r && key.s === s) {
      key.taken = true;
      world.keysHeld++;
      world.score += 250;
      sfx('key');
      if (world.keysHeld >= level.keys.length) {
        world.gateOpen = true;
        say(world, 'GATE OPEN — swim for the EXIT at the centre!', 3.4);
        sfx('gate');
      } else {
        say(world, `Key ${world.keysHeld} of ${level.keys.length} — the gate still holds.`);
      }
    }
  }
  for (const gem of level.gems) {
    if (!gem.taken && gem.r === r && gem.s === s) {
      gem.taken = true;
      world.gemsGot++;
      world.combo = world.comboT > 0 ? world.combo + 1 : 1;
      world.comboT = 4;
      const pts = 40 + (world.combo - 1) * 20;
      world.score += pts;
      sfx('gem', world.combo);
      world.ripples.push({ x: world.hero.x, y: world.hero.y, t: 0, label: `+${pts}` });
    }
  }
}

function tryStep(world, r, s) {
  const { hero, level } = world;
  if (hero.moving) return false;
  const open = neighbours(level.maze, hero.r, hero.s).some((n) => n.r === r && n.s === s);
  if (!open) return false;
  const c = cellCenter(level.maze, r, s);
  hero.tx = c.x; hero.ty = c.y; hero.tr = r; hero.ts = s;
  hero.face = Math.atan2(c.y - hero.y, c.x - hero.x);
  hero.moving = true;
  world.moves++;
  world.totalMoves++;
  return true;
}

// Arrow keys move in SCREEN direction: pick the open neighbour whose
// centre best matches the pressed direction, wherever on the disc the
// diver is. Inward at the gate ring enters the EXIT when it is open.
export function stepInDirection(world, dx, dy) {
  if (world.phase !== 'play') return;
  const { hero, level } = world;
  if (hero.moving) return;
  world.route = [];
  let best = null;
  let bestDot = 0.12;
  for (const n of neighbours(level.maze, hero.r, hero.s)) {
    const c = cellCenter(level.maze, n.r, n.s);
    const vx = c.x - hero.x, vy = c.y - hero.y;
    const len = Math.hypot(vx, vy) || 1;
    const dot = (vx * dx + vy * dy) / len;
    if (dot > bestDot) { bestDot = dot; best = n; }
  }
  if (hero.r === 0) {
    const vx = DISC.cx - hero.x, vy = DISC.cy - hero.y;
    const len = Math.hypot(vx, vy) || 1;
    const dot = (vx * dx + vy * dy) / len;
    if (dot > bestDot) {
      if (world.gateOpen) { completeLevel(world); return; }
      say(world, `The gate needs ${level.keys.length - world.keysHeld} more key(s).`, 1.8);
      sfx('locked');
      return;
    }
  }
  if (best) tryStep(world, best.r, best.s);
}

// Mouse: click a corridor and the diver plots the shortest route there.
export function setWaypoint(world, r, s) {
  if (world.phase !== 'play') return;
  const path = bfsPath(world.level.maze, { r: world.hero.r, s: world.hero.s }, { r, s });
  if (path.length > 1) {
    world.route = path.slice(1);
    sfx('ping');
  }
}

export function fireSonar(world) {
  if (world.phase !== 'play' || world.sonarCd > 0) return;
  const { level, hero } = world;
  const target = world.gateOpen
    ? level.gateCell
    : level.keys.find((k) => !k.taken) || level.gateCell;
  world.sonarPath = bfsPath(level.maze, { r: hero.r, s: hero.s }, target);
  world.sonarT = 4.5;
  world.sonarCd = 9;
  sfx('sonar');
  say(world, world.gateOpen ? 'Sonar: route to the EXIT gate.' : 'Sonar: route to the next key.', 2);
}

function completeLevel(world) {
  const timeBonus = Math.round(world.timeLeft) * 10;
  const heartBonus = world.hearts * 150;
  world.score += 500 + timeBonus + heartBonus;
  world.totalTime += world.timeTotal - world.timeLeft;
  world.totalGems += world.gemsGot;
  world.stars = 1
    + (world.timeLeft > world.timeTotal * 0.28 ? 1 : 0)
    + (world.hearts === 3 && world.gemsGot >= world.level.gems.length * 0.4 ? 1 : 0);
  world.unlocked = Math.max(world.unlocked, Math.min(5, world.depth + 1));
  world.phase = world.depth >= 5 ? 'champion' : 'level-complete';
  sfx('win');
}

function failLevel(world, why) {
  if (world.phase !== 'play') return;
  world.phase = 'failed';
  world.failReason = why;
  sfx('lose');
}

function hurt(world, why) {
  if (world.invulnT > 0 || world.phase !== 'play') return;
  world.hearts--;
  world.invulnT = 2.2;
  world.shake = 0.35;
  world.combo = 0;
  sfx('hurt');
  if (world.hearts <= 0) failLevel(world, why === 'eel' ? 'The eels got you.' : 'The flood got you.');
  else say(world, why === 'eel' ? 'An eel bites! Swim, swim!' : 'The flood is over your head — get inward!', 2.2);
}

function moveActor(actor, speed, dt) {
  if (actor.tx === null) return false;
  const dx = actor.tx - actor.x, dy = actor.ty - actor.y;
  const dist = Math.hypot(dx, dy);
  const step = speed * dt;
  if (dist <= step) {
    actor.x = actor.tx; actor.y = actor.ty;
    actor.r = actor.tr; actor.s = actor.ts;
    actor.tx = null; actor.ty = null;
    actor.moving = false;
    return true;
  }
  actor.x += (dx / dist) * step;
  actor.y += (dy / dist) * step;
  return false;
}

export function updateWorld(world, dt) {
  world.time += dt;
  if (world.messageT > 0) world.messageT -= dt;
  if (world.shake > 0) world.shake -= dt;
  world.ripples = world.ripples.filter((rp) => (rp.t += dt) < 0.9);
  if (world.phase !== 'play') return;

  world.timeLeft -= dt;
  if (world.comboT > 0) { world.comboT -= dt; if (world.comboT <= 0) world.combo = 0; }
  if (world.invulnT > 0) world.invulnT -= dt;
  if (world.sonarT > 0) world.sonarT -= dt;
  if (world.sonarCd > 0) world.sonarCd -= dt;

  const sprinting = world.shiftHeld && world.stamina > 0.02;
  if (world.shiftHeld && world.hero.moving) world.stamina = Math.max(0, world.stamina - dt * 0.34);
  else world.stamina = Math.min(1, world.stamina + dt * 0.22);

  if (!world.hero.moving) {
    if (world.held) stepInDirection(world, world.held.x, world.held.y);
    else if (world.route.length) {
      const nxt = world.route[0];
      if (tryStep(world, nxt.r, nxt.s)) world.route.shift();
      else world.route = [];
    }
  }
  const heroSpeed = (sprinting ? 238 : 160) * (heroInFlood(world) ? 0.62 : 1);
  if (moveActor(world.hero, heroSpeed, dt)) enterCell(world, world.hero.r, world.hero.s);

  for (const eel of world.eels) {
    if (eel.tx === null) {
      eel.wait -= dt;
      if (eel.wait <= 0) {
        const path = bfsPath(world.level.maze, { r: eel.r, s: eel.s }, { r: world.hero.r, s: world.hero.s });
        if (path.length > 1) {
          const nxt = path[1];
          const c = cellCenter(world.level.maze, nxt.r, nxt.s);
          eel.tx = c.x; eel.ty = c.y; eel.tr = nxt.r; eel.ts = nxt.s; eel.moving = true;
        }
        eel.wait = 0.16;
      }
    } else {
      moveActor(eel, 118 + world.depth * 7, dt);
    }
    const d = Math.hypot(eel.x - world.hero.x, eel.y - world.hero.y);
    if (d < 24 && world.invulnT <= 0) {
      hurt(world, 'eel');
      const p = cellCenter(world.level.maze, eel.home.r, eel.home.s);
      eel.r = eel.home.r; eel.s = eel.home.s; eel.x = p.x; eel.y = p.y;
      eel.tx = null; eel.ty = null; eel.moving = false; eel.wait = 1.2;
    }
  }

  if (heroInFlood(world)) {
    world.floodWarnT += dt;
    if (world.floodWarnT > 2.6) {
      world.floodWarnT = 0;
      hurt(world, 'flood');
    }
  } else {
    world.floodWarnT = Math.max(0, world.floodWarnT - dt * 2);
  }

  if (world.timeLeft <= 0) {
    world.timeLeft = 0;
    failLevel(world, 'The flood took the whole ring.');
  }
}
