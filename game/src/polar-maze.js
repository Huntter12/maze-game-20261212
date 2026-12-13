// FLOODRING polar maze: concentric rings x sectors. Ring 0 hugs the EXIT
// gate at the centre, the last ring is the outer shore where the diver
// starts. Walls are either arcs (between two rings) or spokes (between
// two neighbouring sectors). A randomised spanning tree carves the
// labyrinth, then a braid pass knocks out extra walls so there is always
// more than one route — and a wrong one the flood can punish.

import { makeRng, shuffleWith } from './rng.js';

export const LEVELS = [
  { rings: 6, sectors: 24, time: 95,  keys: 1, eels: 1, gems: 14, braid: 0.16 },
  { rings: 6, sectors: 28, time: 105, keys: 2, eels: 1, gems: 16, braid: 0.14 },
  { rings: 7, sectors: 28, time: 115, keys: 2, eels: 2, gems: 18, braid: 0.12 },
  { rings: 7, sectors: 32, time: 120, keys: 2, eels: 2, gems: 20, braid: 0.10 },
  { rings: 8, sectors: 36, time: 130, keys: 3, eels: 3, gems: 22, braid: 0.09 },
];

export function cellId(maze, r, s) {
  return r * maze.sectors + ((s % maze.sectors) + maze.sectors) % maze.sectors;
}

// Open neighbours of a cell: angular (same ring) and radial (ring +- 1).
export function neighbours(maze, r, s) {
  const S = maze.sectors;
  const out = [];
  if (!maze.spoke[r][(s + S - 1) % S]) out.push({ r, s: (s + S - 1) % S });
  if (!maze.spoke[r][s]) out.push({ r, s: (s + 1) % S });
  if (r > 0 && !maze.arc[r - 1][s]) out.push({ r: r - 1, s });
  if (r < maze.rings - 1 && !maze.arc[r][s]) out.push({ r: r + 1, s });
  return out;
}

// Breadth-first distances over the ring graph; -1 = unreachable.
export function bfsDistances(maze, from) {
  const dist = new Array(maze.rings * maze.sectors).fill(-1);
  const queue = [from];
  dist[cellId(maze, from.r, from.s)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d = dist[cellId(maze, cur.r, cur.s)];
    for (const nxt of neighbours(maze, cur.r, cur.s)) {
      const id = cellId(maze, nxt.r, nxt.s);
      if (dist[id] === -1) { dist[id] = d + 1; queue.push(nxt); }
    }
  }
  return dist;
}

// Shortest open path from -> to as a cell list (both ends included), or [].
export function bfsPath(maze, from, to) {
  const prev = new Map();
  const seen = new Set([cellId(maze, from.r, from.s)]);
  const queue = [from];
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.r === to.r && cur.s === to.s) break;
    for (const nxt of neighbours(maze, cur.r, cur.s)) {
      const id = cellId(maze, nxt.r, nxt.s);
      if (!seen.has(id)) {
        seen.add(id);
        prev.set(id, cur);
        queue.push(nxt);
      }
    }
  }
  if (!seen.has(cellId(maze, to.r, to.s))) return [];
  const path = [];
  let cur = to;
  while (cur) {
    path.push(cur);
    if (cur.r === from.r && cur.s === from.s) break;
    cur = prev.get(cellId(maze, cur.r, cur.s));
  }
  return path.reverse();
}

export function generateLevel(depth, seed) {
  const cfg = LEVELS[depth - 1];
  const rng = makeRng(seed + depth * 7919);
  const { rings: R, sectors: S } = cfg;
  // spoke[r][s]: wall between sector s and s+1 in ring r.
  // arc[r][s]:   wall between ring r and r+1 at sector s.
  const spoke = Array.from({ length: R }, () => new Array(S).fill(true));
  const arc = Array.from({ length: R - 1 }, () => new Array(S).fill(true));
  const maze = { rings: R, sectors: S, spoke, arc };

  // Spanning tree by randomised DFS from the outer shore.
  const start = { r: R - 1, s: Math.floor(S / 4) }; // bottom of the disc
  const visited = new Set([cellId(maze, start.r, start.s)]);
  const stack = [start];
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = [];
    const cand = [
      { r: cur.r, s: (cur.s + S - 1) % S, wall: () => { spoke[cur.r][(cur.s + S - 1) % S] = false; } },
      { r: cur.r, s: (cur.s + 1) % S, wall: () => { spoke[cur.r][cur.s] = false; } },
      ...(cur.r > 0 ? [{ r: cur.r - 1, s: cur.s, wall: () => { arc[cur.r - 1][cur.s] = false; } }] : []),
      ...(cur.r < R - 1 ? [{ r: cur.r + 1, s: cur.s, wall: () => { arc[cur.r][cur.s] = false; } }] : []),
    ];
    for (const c of cand) if (!visited.has(cellId(maze, c.r, c.s))) options.push(c);
    if (!options.length) { stack.pop(); continue; }
    const pick = options[Math.floor(rng() * options.length)];
    pick.wall();
    visited.add(cellId(maze, pick.r, pick.s));
    stack.push({ r: pick.r, s: pick.s });
  }

  // Braid: knock out a share of the remaining walls for loops and
  // route choices (fewer dead ends as levels rise).
  for (let r = 0; r < R; r++) {
    for (let s = 0; s < S; s++) {
      if (spoke[r][s] && rng() < cfg.braid) spoke[r][s] = false;
      if (r < R - 1 && arc[r][s] && rng() < cfg.braid) arc[r][s] = false;
    }
  }

  const dist = bfsDistances(maze, start);
  const cells = [];
  for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) cells.push({ r, s, d: dist[cellId(maze, r, s)] });

  // Keys sit in the inner-middle rings, far from the start and from each
  // other, so the run must dive deep before the centre gate will open.
  const keyPool = shuffleWith(rng, cells.filter((c) => c.r >= 1 && c.r <= R - 3 && c.d > R * 2));
  const keys = [];
  for (const c of keyPool) {
    if (keys.length >= cfg.keys) break;
    if (keys.every((k) => Math.abs(k.s - c.s) > S / 5 || Math.abs(k.r - c.r) > 1)) {
      keys.push({ r: c.r, s: c.s, taken: false });
    }
  }
  while (keys.length < cfg.keys) {
    const c = keyPool[keys.length % keyPool.length];
    keys.push({ r: c.r, s: (c.s + keys.length * 5) % S, taken: false });
  }

  // Gems: the outer rings flood first, so the richest pickings are the
  // riskiest — grab them early or leave them to the water.
  const gemPool = shuffleWith(rng, cells.filter((c) =>
    !(c.r === start.r && c.s === start.s) && !keys.some((k) => k.r === c.r && k.s === c.s)));
  const gems = gemPool.slice(0, cfg.gems).map((c, i) => ({
    r: c.r, s: c.s, taken: false, hue: i % 3,
  }));

  // Eels spawn mid-disc, far from the diver's shore.
  const eelPool = shuffleWith(rng, cells.filter((c) => c.r >= 2 && c.r <= R - 2 && c.d > R * 2));
  const eelSpawns = eelPool.slice(0, cfg.eels).map((c) => ({ r: c.r, s: c.s }));

  // The solution the chart hints at: shore -> every key -> centre gate.
  let solution = [];
  let from = start;
  for (const key of keys) {
    solution = solution.concat(bfsPath(maze, from, key).slice(solution.length ? 1 : 0));
    from = key;
  }
  const inner = cells.filter((c) => c.r === 0)
    .sort((a, b) => bfsDistances(maze, from)[cellId(maze, a.r, a.s)] - bfsDistances(maze, from)[cellId(maze, b.r, b.s)])[0];
  solution = solution.concat(bfsPath(maze, from, inner).slice(1));

  return { cfg, maze, start, keys, gems, eelSpawns, solution, gateCell: inner };
}
