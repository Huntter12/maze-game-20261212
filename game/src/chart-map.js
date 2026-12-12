// The chart itself: explored corridors are inked onto parchment, the rest
// stays deep water. The right-hand panel is the atlas page filling in as the
// hero wades — hero dot, exit star, keys, gates, fragments, ink route and a
// compass bearing toward the Astrolabe Door.

import { idx, isFloor } from './maze-gen.js';

export function revealAround(world, cx, cy, radius) {
  const { maze } = world.level;
  let newly = 0;
  for (let y = Math.floor(cy - radius); y <= cy + radius; y++) {
    for (let x = Math.floor(cx - radius); x <= cx + radius; x++) {
      if (x < 0 || y < 0 || x >= maze.w || y >= maze.h) continue;
      if (Math.hypot(x - cx, y - cy) > radius) continue;
      const i = idx(maze, x, y);
      if (!world.explored.has(i)) { world.explored.add(i); newly++; }
    }
  }
  return newly;
}

export function chartPercent(world) {
  const { maze, floorCount } = world.level;
  let inked = 0;
  for (const i of world.explored) if (maze.tiles[i] === 1) inked++;
  return Math.round((inked / floorCount) * 100);
}

export function bearingToExit(world) {
  const { exit } = world.level;
  return Math.atan2(exit.y - world.hero.y, exit.x - world.hero.x);
}

export function exitCharted(world) {
  const { maze, exit } = world.level;
  return world.explored.has(idx(maze, exit.x, exit.y));
}

// Geometry of the chart panel, shared by rendering and mouse clicks.
export function chartGeometry(world, panel) {
  const { maze } = world.level;
  const cell = Math.min((panel.w - 28) / maze.w, (panel.h - 118) / maze.h);
  const w = cell * maze.w, h = cell * maze.h;
  return { cell, x: panel.x + (panel.w - w) / 2, y: panel.y + 52 + ((panel.h - 118) - h) / 2, w, h };
}

export function chartTileAt(world, panel, px, py) {
  const g = chartGeometry(world, panel);
  const tx = Math.floor((px - g.x) / g.cell);
  const ty = Math.floor((py - g.y) / g.cell);
  const { maze } = world.level;
  if (tx < 0 || ty < 0 || tx >= maze.w || ty >= maze.h) return null;
  return { x: tx, y: ty };
}

function star(ctx, x, y, r, points = 8) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawChartPanel(ctx, world, panel) {
  const { maze, exit, gates, keys, fragments } = world.level;
  ctx.save();
  // Parchment page with a gilt edge.
  ctx.fillStyle = '#101d33';
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 2;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f3d98b';
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('LABYRINTH MAP', panel.x + panel.w / 2, panel.y + 27);
  ctx.fillStyle = '#9fc6d8';
  ctx.font = '600 12px Georgia, serif';
  ctx.fillText(`Level ${world.depth} · ${world.level.cfg.name} · map ${chartPercent(world)}% found`, panel.x + panel.w / 2, panel.y + 45);

  const g = chartGeometry(world, panel);
  ctx.fillStyle = '#071426';
  ctx.fillRect(g.x - 4, g.y - 4, g.w + 8, g.h + 8);
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    const i = idx(maze, x, y);
    const seen = world.explored.has(i);
    if (!seen) continue;
    ctx.fillStyle = maze.tiles[i] === 1 ? '#f2dfae' : '#1e6b4a';
    ctx.fillRect(g.x + x * g.cell, g.y + y * g.cell, g.cell + 0.5, g.cell + 0.5);
  }
  // Silted dead ends inked as brown smudges once found.
  ctx.fillStyle = 'rgba(146,104,52,0.85)';
  for (const i of world.level.silt) {
    if (!world.explored.has(i)) continue;
    ctx.fillRect(g.x + (i % maze.w) * g.cell + 1, g.y + Math.floor(i / maze.w) * g.cell + 1, g.cell - 2, g.cell - 2);
  }
  const centre = (p) => ({ x: g.x + (p.x + 0.5) * g.cell, y: g.y + (p.y + 0.5) * g.cell });

  // Ink route mirrored on the chart.
  if (world.route && world.route.length > 1) {
    ctx.strokeStyle = '#ff5d47';
    ctx.lineWidth = Math.max(2, g.cell * 0.28);
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    world.route.forEach((p, i) => {
      const c = centre(p);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  for (const f of fragments) {
    if (f.taken || !world.explored.has(idx(maze, f.x, f.y))) continue;
    const c = centre(f);
    ctx.fillStyle = '#35d3e8';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - g.cell * 0.42); ctx.lineTo(c.x + g.cell * 0.34, c.y);
    ctx.lineTo(c.x, c.y + g.cell * 0.42); ctx.lineTo(c.x - g.cell * 0.34, c.y);
    ctx.closePath(); ctx.fill();
  }
  for (const k of keys) {
    if (k.taken || !world.explored.has(idx(maze, k.x, k.y))) continue;
    const c = centre(k);
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(c.x, c.y, g.cell * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5410';
    ctx.beginPath(); ctx.arc(c.x, c.y, g.cell * 0.17, 0, Math.PI * 2); ctx.fill();
  }
  for (const gate of gates) {
    if (!world.explored.has(idx(maze, gate.x, gate.y))) continue;
    const c = centre(gate);
    ctx.fillStyle = gate.open ? '#57c785' : '#e2483d';
    ctx.fillRect(c.x - g.cell * 0.42, c.y - g.cell * 0.42, g.cell * 0.84, g.cell * 0.84);
    ctx.strokeStyle = '#fff2cf'; ctx.lineWidth = 1.4;
    ctx.strokeRect(c.x - g.cell * 0.42, c.y - g.cell * 0.42, g.cell * 0.84, g.cell * 0.84);
  }

  // The Astrolabe Door: a gold star once charted, a bearing needle until then.
  const ec = centre(exit);
  if (exitCharted(world)) {
    ctx.fillStyle = '#ffd34d';
    star(ctx, ec.x, ec.y, g.cell * 0.95);
    ctx.fill();
    ctx.strokeStyle = '#8a5d10'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  const hc = centre(world.hero);
  if (!exitCharted(world)) {
    const a = bearingToExit(world);
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(hc.x + Math.cos(a) * g.cell * 0.8, hc.y + Math.sin(a) * g.cell * 0.8);
    ctx.lineTo(hc.x + Math.cos(a) * g.cell * 1.7, hc.y + Math.sin(a) * g.cell * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.font = '700 12px Georgia, serif';
    ctx.fillText('?', ec.x, ec.y + 4);
  }
  // Gems and sentinels on the map once found.
  for (const gem of world.level.gems) {
    if (gem.taken || !world.explored.has(idx(maze, gem.x, gem.y))) continue;
    const c = centre(gem);
    ctx.fillStyle = '#ff3d71';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - g.cell * 0.4); ctx.lineTo(c.x + g.cell * 0.3, c.y);
    ctx.lineTo(c.x, c.y + g.cell * 0.4); ctx.lineTo(c.x - g.cell * 0.3, c.y);
    ctx.closePath(); ctx.fill();
  }
  for (const sen of world.sentinels || []) {
    if (!world.explored.has(idx(maze, sen.x, sen.y))) continue;
    const c = centre(sen);
    ctx.fillStyle = '#ff2040';
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(4, g.cell * 0.5), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('!', c.x, c.y + 3.5);
  }
  // Hero dot, coral with a white ring: findable at any size.
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath(); ctx.arc(hc.x, hc.y, Math.max(4, g.cell * 0.52), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();

  // Legend + controls under the chart.
  const ly = panel.y + panel.h - 52;
  ctx.font = '600 11.5px Georgia, serif';
  ctx.textAlign = 'left';
  const legend = [
    ['#ff5d47', 'you'], ['#ffd34d', 'EXIT'], ['#ff2040', 'sentinel'],
    ['#ff3d71', 'gem'], ['#f2dfae', 'found'],
  ];
  let lx = panel.x + 18;
  for (const [colour, label] of legend) {
    ctx.fillStyle = colour;
    ctx.fillRect(lx, ly - 9, 10, 10);
    ctx.fillStyle = '#d7e6ef';
    ctx.fillText(label, lx + 14, ly);
    lx += 14 + ctx.measureText(label).width + 12;
  }
  ctx.fillStyle = '#8fb4c7';
  ctx.font = '600 12px Georgia, serif';
  ctx.fillText('WASD run · SHIFT sprint · click map = route', panel.x + 18, ly + 22);
  ctx.fillText('Space flare · R retry · P pause · 1–5 levels', panel.x + 18, ly + 40);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
