// Maze generation for the flooded archive: a carved tile maze with loops,
// sluice gates on the solution route, brass keys hidden in reachable dead
// ends, chart fragments worth detouring for, current tiles that shove the
// hero, and silted dead ends that make a wrong turn cost tide time.

import { makeRng, shuffleWith } from './rng.js';

export const DIRS = [
  { x: 1, y: 0, name: 'east' }, { x: -1, y: 0, name: 'west' },
  { x: 0, y: 1, name: 'south' }, { x: 0, y: -1, name: 'north' },
];

export const DEPTHS = [
  { name: 'Gate of Vines', w: 21, h: 13, gates: 1, tide: 95, currents: 4, fragments: 4, sentinels: 1, gems: 12 },
  { name: 'Hall of Banners', w: 25, h: 15, gates: 1, tide: 115, currents: 6, fragments: 5, sentinels: 2, gems: 14 },
  { name: 'The Ember Galleries', w: 29, h: 17, gates: 2, tide: 140, currents: 8, fragments: 6, sentinels: 2, gems: 16 },
  { name: 'Rotunda of Guardians', w: 33, h: 19, gates: 2, tide: 165, currents: 10, fragments: 7, sentinels: 3, gems: 18 },
  { name: 'Vault of the Sunken Crown', w: 37, h: 21, gates: 2, tide: 195, currents: 12, fragments: 8, sentinels: 3, gems: 20 },
];

export const idx = (maze, x, y) => y * maze.w + x;
export const inBounds = (maze, x, y) => x >= 0 && y >= 0 && x < maze.w && y < maze.h;
export const isFloor = (maze, x, y) => inBounds(maze, x, y) && maze.tiles[idx(maze, x, y)] === 1;

export function floorNeighbours(maze, x, y) {
  return DIRS.filter((d) => isFloor(maze, x + d.x, y + d.y));
}

// Breadth-first distances over floor tiles; `blocked` is a Set of tile
// indexes treated as walls (closed sluice gates).
export function floodDistances(maze, from, blocked = new Set()) {
  const dist = new Int32Array(maze.w * maze.h).fill(-1);
  const queue = [from];
  dist[idx(maze, from.x, from.y)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    for (const d of DIRS) {
      const nx = cur.x + d.x, ny = cur.y + d.y;
      if (!isFloor(maze, nx, ny)) continue;
      const ni = idx(maze, nx, ny);
      if (dist[ni] !== -1 || blocked.has(ni)) continue;
      dist[ni] = dist[idx(maze, cur.x, cur.y)] + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export function shortestPath(maze, from, to, blocked = new Set()) {
  const dist = floodDistances(maze, to, blocked);
  if (dist[idx(maze, from.x, from.y)] < 0) return null;
  const path = [{ x: from.x, y: from.y }];
  let cur = { x: from.x, y: from.y };
  while (!(cur.x === to.x && cur.y === to.y)) {
    const here = dist[idx(maze, cur.x, cur.y)];
    const step = DIRS.map((d) => ({ x: cur.x + d.x, y: cur.y + d.y }))
      .find((p) => isFloor(maze, p.x, p.y) && dist[idx(maze, p.x, p.y)] === here - 1);
    if (!step) return null;
    path.push(step);
    cur = step;
  }
  return path;
}

function carveMaze(rng, w, h) {
  const tiles = new Uint8Array(w * h);
  const stack = [{ x: 1, y: 1 }];
  tiles[w + 1] = 1;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ x: cur.x + d.x * 2, y: cur.y + d.y * 2, wx: cur.x + d.x, wy: cur.y + d.y }))
      .filter((p) => p.x > 0 && p.y > 0 && p.x < w - 1 && p.y < h - 1 && tiles[p.y * w + p.x] === 0);
    if (!options.length) { stack.pop(); continue; }
    const next = options[Math.floor(rng() * options.length)];
    tiles[next.wy * w + next.wx] = 1;
    tiles[next.y * w + next.x] = 1;
    stack.push({ x: next.x, y: next.y });
  }
  return tiles;
}

// Knock out a few interior walls so the archive has loops: a wrong turn can
// be recovered from, and a current can be ridden as a shortcut.
function braidLoops(rng, maze, count) {
  const candidates = [];
  for (let y = 1; y < maze.h - 1; y++) for (let x = 1; x < maze.w - 1; x++) {
    if (maze.tiles[idx(maze, x, y)] === 1) continue;
    const horiz = isFloor(maze, x - 1, y) && isFloor(maze, x + 1, y) && !isFloor(maze, x, y - 1) && !isFloor(maze, x, y + 1);
    const vert = isFloor(maze, x, y - 1) && isFloor(maze, x, y + 1) && !isFloor(maze, x - 1, y) && !isFloor(maze, x + 1, y);
    if (horiz || vert) candidates.push({ x, y });
  }
  for (const p of shuffleWith(rng, candidates).slice(0, count)) maze.tiles[idx(maze, p.x, p.y)] = 1;
}

export function generateDepth(depthNumber, seed = 20261212) {
  const cfg = DEPTHS[depthNumber - 1];
  const rng = makeRng(seed + depthNumber * 7919);
  const maze = { w: cfg.w, h: cfg.h, tiles: carveMaze(rng, cfg.w, cfg.h) };
  braidLoops(rng, maze, 3 + depthNumber * 2);

  const start = { x: 1, y: cfg.h - 2 };
  const exit = { x: cfg.w - 2, y: 1 };
  const solution = shortestPath(maze, start, exit);
  const onSolution = new Set(solution.map((p) => idx(maze, p.x, p.y)));
  const distFromStart = floodDistances(maze, start);
  const distToExit = floodDistances(maze, exit);

  // Sluice gates sit on the solution route, in plain corridor tiles, so the
  // way onward is visibly barred until a brass key is found.
  const gates = [];
  const gateFractions = cfg.gates === 1 ? [0.58] : [0.42, 0.76];
  for (const frac of gateFractions) {
    let at = Math.floor(solution.length * frac);
    while (at < solution.length - 3) {
      const p = solution[at];
      if (floorNeighbours(maze, p.x, p.y).length === 2 && !gates.some((g) => g.x === p.x && g.y === p.y)) break;
      at++;
    }
    const p = solution[Math.min(at, solution.length - 3)];
    gates.push({ x: p.x, y: p.y, open: false, id: gates.length });
  }
  const gateSet = new Set(gates.map((g) => idx(maze, g.x, g.y)));

  const deadEnds = [];
  for (let y = 1; y < maze.h - 1; y++) for (let x = 1; x < maze.w - 1; x++) {
    if (!isFloor(maze, x, y) || onSolution.has(idx(maze, x, y))) continue;
    if (floorNeighbours(maze, x, y).length === 1) deadEnds.push({ x, y });
  }

  // Each key hides in a dead end reachable before its gate: key i can be
  // reached with gates before it open and gate i still shut. Guaranteed
  // solvable by construction, and the detour is the depth's main decision.
  const keys = [];
  const usedTiles = new Set([idx(maze, start.x, start.y), idx(maze, exit.x, exit.y), ...gateSet]);
  gates.forEach((gate, i) => {
    const blocked = new Set(gates.slice(i).map((g) => idx(maze, g.x, g.y)));
    const reach = floodDistances(maze, start, blocked);
    const pool = deadEnds
      .filter((p) => reach[idx(maze, p.x, p.y)] > 6 && !usedTiles.has(idx(maze, p.x, p.y)))
      .sort((a, b) => reach[idx(maze, b.x, b.y)] - reach[idx(maze, a.x, a.y)]);
    const pick = pool[Math.floor(rng() * Math.min(4, pool.length))] || solution[Math.floor(solution.length * 0.25)];
    keys.push({ x: pick.x, y: pick.y, taken: false, forGate: i });
    usedTiles.add(idx(maze, pick.x, pick.y));
  });

  // Chart fragments reward the other dead ends; the rest silt up.
  const fragmentPool = shuffleWith(rng, deadEnds.filter((p) => !usedTiles.has(idx(maze, p.x, p.y))));
  const fragments = fragmentPool.slice(0, cfg.fragments).map((p) => ({ x: p.x, y: p.y, taken: false }));
  fragments.forEach((f) => usedTiles.add(idx(maze, f.x, f.y)));
  const silt = new Set(fragmentPool.slice(cfg.fragments).map((p) => idx(maze, p.x, p.y)));
  // Shallow depths can run out of spare dead ends; silt then pools in the
  // approach tiles of fragment dead ends, so the detour back still drags.
  if (silt.size < 3) {
    for (const frag of fragments) {
      if (silt.size >= 3) break;
      const approach = floorNeighbours(maze, frag.x, frag.y)[0];
      if (approach && !onSolution.has(idx(maze, frag.x + approach.x, frag.y + approach.y))) {
        silt.add(idx(maze, frag.x + approach.x, frag.y + approach.y));
      }
    }
  }

  // Currents run along straight corridors toward the exit: ride one for a
  // free tile, or fight it on the way back for a key.
  const currentPool = [];
  for (let y = 1; y < maze.h - 1; y++) for (let x = 1; x < maze.w - 1; x++) {
    if (!isFloor(maze, x, y) || usedTiles.has(idx(maze, x, y))) continue;
    if (floorNeighbours(maze, x, y).length !== 2) continue;
    if (distFromStart[idx(maze, x, y)] < 5) continue;
    currentPool.push({ x, y });
  }
  const currents = new Map();
  for (const p of shuffleWith(rng, currentPool).slice(0, cfg.currents)) {
    const toward = floorNeighbours(maze, p.x, p.y)
      .map((d) => ({ dx: d.x, dy: d.y, d: distToExit[idx(maze, p.x + d.x, p.y + d.y)] }))
      .sort((a, b) => a.d - b.d)[0];
    currents.set(idx(maze, p.x, p.y), { x: p.x, y: p.y, dx: toward.dx, dy: toward.dy });
  }

  // Treasure gems line the corridors (not the solution's first steps), and
  // stone sentinels wake far from the start: danger you can see coming.
  const gemPool = [];
  for (let y = 1; y < maze.h - 1; y++) for (let x = 1; x < maze.w - 1; x++) {
    if (!isFloor(maze, x, y) || usedTiles.has(idx(maze, x, y))) continue;
    if (distFromStart[idx(maze, x, y)] < 4) continue;
    gemPool.push({ x, y });
  }
  const gems = shuffleWith(rng, gemPool).slice(0, cfg.gems)
    .map((g, i) => ({ x: g.x, y: g.y, taken: false, hue: i % 3 }));
  const sentinelPool = gemPool
    .filter((g) => distFromStart[idx(maze, g.x, g.y)] > solution.length * 0.45)
    .sort((a, b) => distFromStart[idx(maze, b.x, b.y)] - distFromStart[idx(maze, a.x, a.y)]);
  const sentinelSpawns = [];
  for (const cand of shuffleWith(rng, sentinelPool.slice(0, 24))) {
    if (sentinelSpawns.length >= cfg.sentinels) break;
    if (sentinelSpawns.every((o) => Math.abs(o.x - cand.x) + Math.abs(o.y - cand.y) > 5)) {
      sentinelSpawns.push({ x: cand.x, y: cand.y });
    }
  }

  let floorCount = 0;
  for (const t of maze.tiles) if (t === 1) floorCount++;

  return {
    cfg, maze, start, exit, solution, gates, keys, fragments, silt, currents, gems, sentinelSpawns,
    floorCount,
    parTime: Math.round(cfg.tide * 0.68),
    parMoves: Math.round(solution.length * 1.45),
  };
}
