// Rendering the flooded archive: indigo stone walls with gilt trim, warm
// parchment corridors where the chart is inked, deep-water dark where it is
// not, cyan current arrows, brass keys, barred sluice gates and the radiant
// Astrolabe Door. The route decision is drawn dashed on the water.

import { idx, isFloor } from './maze-gen.js';
import { tileHash } from './rng.js';
import { drawCartographer } from './hero.js';
import { PLAY, VIEW } from './world.js';

export function cameraFor(world) {
  const cell = VIEW.cell;
  const { maze } = world.level;
  const viewW = PLAY.w / cell, viewH = PLAY.h / cell;
  let camX = world.hero.px + 0.5 - viewW / 2;
  let camY = world.hero.py + 0.5 - viewH / 2;
  camX = maze.w <= viewW ? (maze.w - viewW) / 2 : Math.max(0, Math.min(maze.w - viewW, camX));
  camY = maze.h <= viewH ? (maze.h - viewH) / 2 : Math.max(0, Math.min(maze.h - viewH, camY));
  if (world.shake > 0) {
    const m = world.shake * 7;
    camX += (Math.random() - 0.5) * m / cell;
    camY += (Math.random() - 0.5) * m / cell;
  }
  return { camX, camY, cell };
}

export function tileToScreen(cam, tx, ty) {
  return { x: PLAY.x + (tx - cam.camX) * cam.cell, y: PLAY.y + (ty - cam.camY) * cam.cell };
}

export function screenToTile(world, px, py) {
  const cam = cameraFor(world);
  return {
    x: Math.floor(cam.camX + (px - PLAY.x) / cam.cell),
    y: Math.floor(cam.camY + (py - PLAY.y) / cam.cell),
  };
}

function drawWall(ctx, world, x, y, sx, sy, cell, seen) {
  const { maze } = world.level;
  ctx.fillStyle = seen ? '#28325e' : '#101736';
  ctx.fillRect(sx, sy, cell + 1, cell + 1);
  // Stone courses + flecks, stable per tile.
  ctx.fillStyle = seen ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.03)';
  ctx.fillRect(sx + 2, sy + cell * 0.48, cell - 4, 2);
  const h = tileHash(x, y, 3);
  ctx.fillRect(sx + 4 + h * (cell - 12), sy + 5 + tileHash(x, y, 4) * 10, 5, 3);
  // Gilt trim where stone meets a charted corridor: walls read instantly.
  ctx.fillStyle = seen ? '#c9a24d' : 'rgba(201,162,77,0.28)';
  if (isFloor(maze, x, y + 1)) ctx.fillRect(sx, sy + cell - 3, cell, 3);
  if (isFloor(maze, x, y - 1)) ctx.fillRect(sx, sy, cell, 3);
  if (isFloor(maze, x + 1, y)) ctx.fillRect(sx + cell - 3, sy, 3, cell);
  if (isFloor(maze, x - 1, y)) ctx.fillRect(sx, sy, 3, cell);
  // Bookshelf hint: drowned archive spines in some charted walls.
  if (seen && tileHash(x, y, 9) > 0.72) {
    const cols = ['#7a3b4f', '#2e6b6b', '#8a6a2b', '#44548c'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[(i + Math.floor(h * 4)) % 4];
      ctx.fillRect(sx + 6 + i * 7, sy + 9, 5, cell - 20);
    }
    ctx.fillStyle = 'rgba(255,211,77,0.75)';
    ctx.fillRect(sx + 6, sy + 13, 26, 2);
  }
}

function drawFloor(ctx, world, x, y, sx, sy, cell, seen) {
  const i = idx(world.level.maze, x, y);
  if (!seen) {
    ctx.fillStyle = '#0e4258';
    ctx.fillRect(sx, sy, cell + 1, cell + 1);
    // Faint wavelets on uncharted water.
    ctx.strokeStyle = 'rgba(110,205,230,0.34)';
    ctx.lineWidth = 1.6;
    const off = (tileHash(x, y, 5) * 14 + world.time * 7) % 22;
    ctx.beginPath();
    ctx.arc(sx + 8 + off, sy + cell * 0.62, 6, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    return;
  }
  const silted = world.level.silt.has(i);
  ctx.fillStyle = silted ? '#c8a06a' : '#ecd9ab';
  ctx.fillRect(sx, sy, cell + 1, cell + 1);
  // Parchment grain + a shallow water sheen: charted, but still flooded.
  ctx.fillStyle = 'rgba(160,120,60,0.16)';
  ctx.fillRect(sx + tileHash(x, y, 1) * (cell - 8), sy + tileHash(x, y, 2) * (cell - 5), 7, 3);
  ctx.fillStyle = 'rgba(64,170,200,0.20)';
  ctx.fillRect(sx, sy + cell - 9, cell, 9);
  ctx.strokeStyle = 'rgba(140,105,55,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx + 0.5, sy + 0.5, cell - 1, cell - 1);
  if (silted) {
    ctx.fillStyle = 'rgba(110,76,36,0.55)';
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(sx + 6 + tileHash(x, y, 20 + k) * (cell - 12), sy + 8 + tileHash(x, y, 30 + k) * (cell - 16), 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCurrent(ctx, c, sx, sy, cell, time) {
  ctx.save();
  ctx.translate(sx + cell / 2, sy + cell / 2);
  ctx.rotate(Math.atan2(c.dy, c.dx));
  const pulse = 0.75 + Math.sin(time * 5 + c.x) * 0.25;
  ctx.fillStyle = `rgba(23,165,196,${0.32 * pulse})`;
  ctx.fillRect(-cell / 2 + 2, -cell / 2 + 2, cell - 4, cell - 4);
  ctx.fillStyle = '#0e7d99';
  for (let i = -1; i <= 1; i++) {
    const ox = i * 11 + ((time * 26) % 11) - 5;
    ctx.beginPath();
    ctx.moveTo(ox - 4, -8); ctx.lineTo(ox + 5, 0); ctx.lineTo(ox - 4, 8);
    ctx.lineTo(ox - 1, 0); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawKey(ctx, sx, sy, cell, time) {
  const bobY = Math.sin(time * 3.2) * 2.4;
  ctx.save();
  ctx.translate(sx + cell / 2, sy + cell / 2 + bobY);
  ctx.shadowColor = '#ffd34d'; ctx.shadowBlur = 13;
  ctx.strokeStyle = '#d99a16'; ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.arc(-6, 0, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(15, 0); ctx.stroke();
  ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(10, 7); ctx.moveTo(15, 0); ctx.lineTo(15, 9); ctx.stroke();
  ctx.restore();
}

function drawFragment(ctx, sx, sy, cell, time) {
  const bobY = Math.sin(time * 2.7 + sx) * 2;
  ctx.save();
  ctx.translate(sx + cell / 2, sy + cell / 2 + bobY);
  ctx.rotate(Math.sin(time * 1.8 + sy) * 0.22);
  ctx.shadowColor = '#35d3e8'; ctx.shadowBlur = 12;
  ctx.fillStyle = '#bdf3fb';
  ctx.strokeStyle = '#12839c'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-10, -8); ctx.lineTo(10, -10); ctx.lineTo(8, 10); ctx.lineTo(-9, 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#12839c';
  ctx.beginPath();
  ctx.moveTo(-6, 3); ctx.quadraticCurveTo(-1, -4, 4, 1); ctx.quadraticCurveTo(6, 4, 7, -5);
  ctx.stroke();
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath(); ctx.arc(-4, -3, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGate(ctx, gate, sx, sy, cell, time) {
  ctx.save();
  ctx.fillStyle = gate.open ? 'rgba(87,199,133,0.30)' : 'rgba(226,72,61,0.24)';
  ctx.fillRect(sx + 1, sy + 1, cell - 2, cell - 2);
  // Bronze sluice frame.
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(sx + 1, sy + 1, 6, cell - 2);
  ctx.fillRect(sx + cell - 7, sy + 1, 6, cell - 2);
  ctx.fillRect(sx + 1, sy + 1, cell - 2, 6);
  if (!gate.open) {
    ctx.fillStyle = '#4a3421';
    for (let i = 0; i < 4; i++) ctx.fillRect(sx + 10 + i * 6.4, sy + 6, 4, cell - 10);
    ctx.fillStyle = '#c9a24d';
    ctx.fillRect(sx + 6, sy + cell / 2 - 3, cell - 12, 6);
    // Padlock.
    ctx.fillStyle = '#ffd34d';
    ctx.shadowColor = '#ffd34d'; ctx.shadowBlur = 9;
    ctx.fillRect(sx + cell / 2 - 6, sy + cell / 2 - 2, 12, 11);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#8a5d10'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(sx + cell / 2, sy + cell / 2 - 2, 5, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#5d3c1a';
    ctx.beginPath(); ctx.arc(sx + cell / 2, sy + cell / 2 + 3.4, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    // Raised bars, water rushing through.
    ctx.fillStyle = '#4a3421';
    for (let i = 0; i < 4; i++) ctx.fillRect(sx + 10 + i * 6.4, sy + 6, 4, 9);
    ctx.strokeStyle = 'rgba(160,235,248,0.85)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      const yy = sy + 16 + i * 8 + Math.sin(time * 6 + i * 2) * 1.6;
      ctx.beginPath(); ctx.moveTo(sx + 8, yy); ctx.quadraticCurveTo(sx + cell / 2, yy - 4, sx + cell - 8, yy); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawExitDoor(ctx, sx, sy, cell, time) {
  const pulse = 0.5 + Math.sin(time * 3.4) * 0.5;
  ctx.save();
  // Light shaft spilling from the door.
  const grad = ctx.createRadialGradient(sx + cell / 2, sy + cell / 2, 4, sx + cell / 2, sy + cell / 2, cell * 2.1);
  grad.addColorStop(0, `rgba(255,211,77,${0.5 + pulse * 0.25})`);
  grad.addColorStop(1, 'rgba(255,211,77,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(sx - cell * 1.6, sy - cell * 1.6, cell * 4.2, cell * 4.2);
  // Golden arch.
  ctx.fillStyle = '#8a5d10';
  ctx.beginPath();
  ctx.moveTo(sx + 4, sy + cell - 2);
  ctx.lineTo(sx + 4, sy + 16);
  ctx.quadraticCurveTo(sx + cell / 2, sy - 6, sx + cell - 4, sy + 16);
  ctx.lineTo(sx + cell - 4, sy + cell - 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.moveTo(sx + 8, sy + cell - 2);
  ctx.lineTo(sx + 8, sy + 17);
  ctx.quadraticCurveTo(sx + cell / 2, sy - 1, sx + cell - 8, sy + 17);
  ctx.lineTo(sx + cell - 8, sy + cell - 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.moveTo(sx + 13, sy + cell - 2);
  ctx.lineTo(sx + 13, sy + 19);
  ctx.quadraticCurveTo(sx + cell / 2, sy + 5, sx + cell - 13, sy + 19);
  ctx.lineTo(sx + cell - 13, sy + cell - 2);
  ctx.closePath(); ctx.fill();
  // Compass rose on the door.
  ctx.translate(sx + cell / 2, sy + cell / 2 + 3);
  ctx.rotate(time * 0.35);
  ctx.fillStyle = '#b97e12';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(3, 0); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawPlayfield(ctx, world) {
  const cam = cameraFor(world);
  const { maze, exit, gates, keys, fragments, currents } = world.level;
  const cell = cam.cell;
  ctx.save();
  ctx.beginPath();
  ctx.rect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
  ctx.clip();
  ctx.fillStyle = '#071426';
  ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);

  const x0 = Math.max(0, Math.floor(cam.camX) - 1), x1 = Math.min(maze.w - 1, Math.ceil(cam.camX + PLAY.w / cell) + 1);
  const y0 = Math.max(0, Math.floor(cam.camY) - 1), y1 = Math.min(maze.h - 1, Math.ceil(cam.camY + PLAY.h / cell) + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const s = tileToScreen(cam, x, y);
    const seen = world.explored.has(idx(maze, x, y));
    if (maze.tiles[idx(maze, x, y)] === 1) drawFloor(ctx, world, x, y, s.x, s.y, cell, seen);
    else drawWall(ctx, world, x, y, s.x, s.y, cell, seen);
  }

  for (const c of currents.values()) {
    if (!world.explored.has(idx(maze, c.x, c.y))) continue;
    const s = tileToScreen(cam, c.x, c.y);
    drawCurrent(ctx, c, s.x, s.y, cell, world.time);
  }

  // Ink trail breadcrumbs along the route already waded this depth.
  // (The dashed route ahead is the decision; the wake behind is the proof.)
  if (world.route && world.route.length > 1) {
    ctx.strokeStyle = '#ff5d47';
    ctx.lineWidth = 4.4;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -world.time * 26;
    ctx.lineCap = 'round';
    ctx.beginPath();
    world.route.forEach((p, i) => {
      const s = tileToScreen(cam, p.x + 0.5, p.y + 0.5);
      if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const target = world.route[world.route.length - 1];
    const ts = tileToScreen(cam, target.x + 0.5, target.y + 0.5);
    // Waypoint compass pin.
    ctx.fillStyle = '#ff5d47';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(ts.x, ts.y - 8, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ts.x - 6, ts.y - 2); ctx.lineTo(ts.x + 6, ts.y - 2); ctx.lineTo(ts.x, ts.y + 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(world.route.length - 1), ts.x, ts.y - 4);
  }

  for (const frag of fragments) {
    if (frag.taken || !world.explored.has(idx(maze, frag.x, frag.y))) continue;
    const s = tileToScreen(cam, frag.x, frag.y);
    drawFragment(ctx, s.x, s.y, cell, world.time);
  }
  for (const key of keys) {
    if (key.taken || !world.explored.has(idx(maze, key.x, key.y))) continue;
    const s = tileToScreen(cam, key.x, key.y);
    drawKey(ctx, s.x, s.y, cell, world.time);
  }
  for (const gate of gates) {
    if (!world.explored.has(idx(maze, gate.x, gate.y))) continue;
    const s = tileToScreen(cam, gate.x, gate.y);
    drawGate(ctx, gate, s.x, s.y, cell, world.time);
  }
  if (world.explored.has(idx(maze, exit.x, exit.y))) {
    const s = tileToScreen(cam, exit.x, exit.y);
    drawExitDoor(ctx, s.x, s.y, cell, world.time);
  }

  // Ink-burst flare ring.
  if (world.flareRing) {
    const s = tileToScreen(cam, world.flareRing.x, world.flareRing.y);
    const t = world.flareRing.t / 1.1;
    ctx.strokeStyle = `rgba(53,211,232,${0.9 * (1 - t)})`;
    ctx.lineWidth = 7 * (1 - t) + 1.5;
    ctx.beginPath(); ctx.arc(s.x, s.y, 20 + t * cell * 5.6, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.65 * (1 - t)})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(s.x, s.y, 12 + t * cell * 4.4, 0, Math.PI * 2); ctx.stroke();
  }

  // Particles (splashes, gate spray, fragment sparkles).
  for (const p of world.particles) {
    const s = tileToScreen(cam, p.x, p.y);
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(s.x, s.y, p.r * cell, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The hero, bump offset and all.
  const hero = world.hero;
  let hx = hero.px + 0.5, hy = hero.py + 0.5;
  if (hero.bumpT > 0) { hx += hero.bumpDx * hero.bumpT * 0.55; hy += hero.bumpDy * hero.bumpT * 0.55; }
  const hs = tileToScreen(cam, hx, hy);
  drawCartographer(ctx, hs.x, hs.y - 2, 1.16, hero.facing, hero.walkPhase, world.time);

  // Floaters.
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    const s = tileToScreen(cam, f.x, f.y - f.t * 0.55);
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.9);
    ctx.font = '800 17px Georgia, serif';
    ctx.strokeStyle = 'rgba(6,20,36,0.9)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, s.x, s.y);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, s.x, s.y);
  }
  ctx.globalAlpha = 1;

  // Tide vignette: the water rises at the frame edges as the clock drowns.
  const tideFrac = Math.max(0, Math.min(1, world.tideLeft / world.level.cfg.tide));
  if (tideFrac < 0.32 && world.phase === 'play') {
    const a = (0.32 - tideFrac) * 1.5;
    const grad = ctx.createLinearGradient(0, PLAY.y + PLAY.h, 0, PLAY.y + PLAY.h * 0.45);
    grad.addColorStop(0, `rgba(14,110,150,${a})`);
    grad.addColorStop(1, 'rgba(14,110,150,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
  }
  ctx.restore();

  // Playfield frame.
  ctx.strokeStyle = '#c9a24d';
  ctx.lineWidth = 2;
  ctx.strokeRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
}
