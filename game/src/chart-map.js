// The factory map: found corridors ink onto the panel, the rest stays
// slate. The right-hand panel fills in as the robot drives — robot dot,
// EXIT star, keys, gates, cores, charge cells, patrol-bot dots, the dashed
// route, and the rotating plates outlined in violet and amber so a turn is
// visible on the map the instant it happens.

import { idx } from './maze-gen.js';
import { PLATE_COLOURS, PLATE_NAMES } from './render.js';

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

// Geometry of the map panel, shared by rendering and mouse clicks.
export function chartGeometry(world, panel) {
  const { maze } = world.level;
  const cell = Math.min((panel.w - 28) / maze.w, (panel.h - 126) / maze.h);
  const w = cell * maze.w, h = cell * maze.h;
  return { cell, x: panel.x + (panel.w - w) / 2, y: panel.y + 54 + ((panel.h - 126) - h) / 2, w, h };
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
  const { maze, exit, gates, keys, cores, plates } = world.level;
  ctx.save();
  // Cream blueprint panel with a brown edge.
  ctx.fillStyle = '#fdf6e0';
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 2.2;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#26303c';
  ctx.font = '800 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FACTORY MAP', panel.x + panel.w / 2, panel.y + 28);
  ctx.fillStyle = '#7a5a30';
  ctx.font = '600 12.5px Georgia, serif';
  ctx.fillText(`Level ${world.depth} · ${world.level.cfg.name} · map ${chartPercent(world)}% found`, panel.x + panel.w / 2, panel.y + 47);

  const g = chartGeometry(world, panel);
  ctx.fillStyle = '#5d7488';
  ctx.fillRect(g.x - 4, g.y - 4, g.w + 8, g.h + 8);
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    const i = idx(maze, x, y);
    if (!world.explored.has(i)) continue;
    ctx.fillStyle = maze.tiles[i] === 1 ? '#fdf3d8' : '#e0523f';
    ctx.fillRect(g.x + x * g.cell, g.y + y * g.cell, g.cell + 0.5, g.cell + 0.5);
  }
  // Oil slicks as dark smudges once found.
  ctx.fillStyle = 'rgba(38,34,52,0.85)';
  for (const i of world.level.oil) {
    if (!world.explored.has(i)) continue;
    ctx.fillRect(g.x + (i % maze.w) * g.cell + 1, g.y + Math.floor(i / maze.w) * g.cell + 1, g.cell - 2, g.cell - 2);
  }
  const centre = (p) => ({ x: g.x + (p.x + 0.5) * g.cell, y: g.y + (p.y + 0.5) * g.cell });

  // The rotating plates, outlined and labelled on the map.
  for (const plate of plates) {
    const colour = PLATE_COLOURS[plate.id % 2];
    ctx.strokeStyle = colour;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(g.x + plate.x * g.cell, g.y + plate.y * g.cell, plate.size * g.cell, plate.size * g.cell);
    ctx.setLineDash([]);
    ctx.fillStyle = colour;
    ctx.font = '800 12px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`⟳${PLATE_NAMES[plate.id]}`, g.x + plate.x * g.cell + 3, g.y + plate.y * g.cell + 14);
  }

  // Route mirrored on the map.
  if (world.route && world.route.length > 1) {
    ctx.strokeStyle = '#ff3d47';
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

  for (const core of cores) {
    if (core.taken || !world.explored.has(idx(maze, core.x, core.y))) continue;
    const c = centre(core);
    ctx.fillStyle = '#12839c';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - g.cell * 0.44); ctx.lineTo(c.x + g.cell * 0.34, c.y);
    ctx.lineTo(c.x, c.y + g.cell * 0.44); ctx.lineTo(c.x - g.cell * 0.34, c.y);
    ctx.closePath(); ctx.fill();
  }
  for (const k of keys) {
    if (k.taken || !world.explored.has(idx(maze, k.x, k.y))) continue;
    const c = centre(k);
    ctx.fillStyle = '#ffd34d';
    ctx.strokeStyle = '#8a5d10'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(c.x, c.y, g.cell * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a5410';
    ctx.beginPath(); ctx.arc(c.x, c.y, g.cell * 0.17, 0, Math.PI * 2); ctx.fill();
  }
  for (const gate of gates) {
    if (!world.explored.has(idx(maze, gate.x, gate.y))) continue;
    const c = centre(gate);
    ctx.fillStyle = gate.open ? '#1fae5f' : '#26303c';
    ctx.fillRect(c.x - g.cell * 0.44, c.y - g.cell * 0.44, g.cell * 0.88, g.cell * 0.88);
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 1.5;
    ctx.strokeRect(c.x - g.cell * 0.44, c.y - g.cell * 0.44, g.cell * 0.88, g.cell * 0.88);
  }

  // EXIT: a green star once found, a bearing needle until then.
  const ec = centre(exit);
  if (exitCharted(world)) {
    ctx.fillStyle = '#1fae5f';
    star(ctx, ec.x, ec.y, g.cell * 0.98);
    ctx.fill();
    ctx.strokeStyle = '#0e6b3c'; ctx.lineWidth = 1.3; ctx.stroke();
  }
  const hc = centre(world.hero);
  if (!exitCharted(world)) {
    const a = bearingToExit(world);
    ctx.strokeStyle = '#1fae5f'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(hc.x + Math.cos(a) * g.cell * 0.8, hc.y + Math.sin(a) * g.cell * 0.8);
    ctx.lineTo(hc.x + Math.cos(a) * g.cell * 1.7, hc.y + Math.sin(a) * g.cell * 1.7);
    ctx.stroke();
    ctx.fillStyle = '#1fae5f';
    ctx.font = '800 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', ec.x, ec.y + 4);
  }
  for (const cell of world.level.gems) {
    if (cell.taken || !world.explored.has(idx(maze, cell.x, cell.y))) continue;
    const c = centre(cell);
    ctx.fillStyle = '#ff3d71';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - g.cell * 0.4); ctx.lineTo(c.x + g.cell * 0.3, c.y);
    ctx.lineTo(c.x, c.y + g.cell * 0.4); ctx.lineTo(c.x - g.cell * 0.3, c.y);
    ctx.closePath(); ctx.fill();
  }
  for (const bot of world.bots || []) {
    if (!world.explored.has(idx(maze, bot.x, bot.y))) continue;
    const c = centre(bot);
    ctx.fillStyle = '#ff2040';
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(4.4, g.cell * 0.52), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 10px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('!', c.x, c.y + 3.5);
  }
  // Robot dot, teal with a white ring.
  ctx.fillStyle = '#12a594';
  ctx.beginPath(); ctx.arc(hc.x, hc.y, Math.max(4.6, g.cell * 0.55), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(hc.x, hc.y, 1.9, 0, Math.PI * 2); ctx.fill();

  // Legend + controls under the map.
  const ly = panel.y + panel.h - 54;
  ctx.font = '700 11.5px Georgia, serif';
  ctx.textAlign = 'left';
  const legend = [
    ['#12a594', 'you'], ['#1fae5f', 'EXIT'], ['#ff2040', 'bot'],
    ['#7c5cff', 'plate'], ['#fdf3d8', 'found'],
  ];
  let lx = panel.x + 18;
  for (const [colour, label] of legend) {
    ctx.fillStyle = colour;
    ctx.fillRect(lx, ly - 9, 10, 10);
    ctx.strokeStyle = 'rgba(38,48,60,0.4)'; ctx.lineWidth = 1;
    ctx.strokeRect(lx, ly - 9, 10, 10);
    ctx.fillStyle = '#26303c';
    ctx.fillText(label, lx + 14, ly);
    lx += 14 + ctx.measureText(label).width + 12;
  }
  ctx.fillStyle = '#7a5a30';
  ctx.font = '700 12.5px Georgia, serif';
  ctx.fillText('WASD drive · SHIFT sprint · click = route', panel.x + 18, ly + 23);
  ctx.fillStyle = '#7c5cff';
  ctx.fillText('SPACE = TURN PLATES · F scan · R retry · P pause', panel.x + 18, ly + 42);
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
