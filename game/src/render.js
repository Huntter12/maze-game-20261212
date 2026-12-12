// Rendering the jungle labyrinth: emerald vine walls with gold trim, warm
// sandstone corridors where the map is found, misty teal where it is not,
// cyan river arrows, golden keys, barred gates, gems, hunting stone
// sentinels and the radiant Crown Gate with its EXIT beacon. The route
// decision is drawn dashed, the breadcrumb trail behind, danger in red.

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
  ctx.fillStyle = seen ? '#1e6b4a' : '#123f36';
  ctx.fillRect(sx, sy, cell + 1, cell + 1);
  // Stone courses + flecks, stable per tile.
  ctx.fillStyle = seen ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.03)';
  ctx.fillRect(sx + 2, sy + cell * 0.48, cell - 4, 2);
  const h = tileHash(x, y, 3);
  ctx.fillRect(sx + 4 + h * (cell - 12), sy + 5 + tileHash(x, y, 4) * 10, 5, 3);
  // Gilt trim where stone meets a charted corridor: walls read instantly.
  ctx.fillStyle = seen ? '#ffd34d' : 'rgba(255,211,77,0.35)';
  if (isFloor(maze, x, y + 1)) ctx.fillRect(sx, sy + cell - 3, cell, 3);
  if (isFloor(maze, x, y - 1)) ctx.fillRect(sx, sy, cell, 3);
  if (isFloor(maze, x + 1, y)) ctx.fillRect(sx + cell - 3, sy, 3, cell);
  if (isFloor(maze, x - 1, y)) ctx.fillRect(sx, sy, 3, cell);
  // Bookshelf hint: drowned archive spines in some charted walls.
  if (seen && tileHash(x, y, 9) > 0.72) {
    const cols = ['#ff5d8f', '#ffb340', '#7ee8f7', '#c39bff'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[(i + Math.floor(h * 4)) % 4];
      ctx.fillRect(sx + 6 + i * 7, sy + 9, 5, cell - 20);
    }
    ctx.fillStyle = 'rgba(255,211,77,0.75)';
    ctx.fillRect(sx + 6, sy + 13, 26, 2);
  }
  // Jungle vines + blossoms spilling over seen walls.
  if (seen && tileHash(x, y, 11) > 0.45) {
    ctx.strokeStyle = 'rgba(64,190,110,0.85)'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx + 4 + h * 20, sy);
    ctx.quadraticCurveTo(sx + 8 + h * 18, sy + cell * 0.4, sx + 5 + h * 22, sy + cell * 0.72);
    ctx.stroke();
    ctx.fillStyle = tileHash(x, y, 12) > 0.5 ? '#ff5d8f' : '#ffb340';
    ctx.beginPath(); ctx.arc(sx + 5 + h * 22, sy + cell * 0.72, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sx + 5 + h * 22, sy + cell * 0.72, 1.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFloor(ctx, world, x, y, sx, sy, cell, seen) {
  const i = idx(world.level.maze, x, y);
  if (!seen) {
    ctx.fillStyle = '#2a7d8c';
    ctx.fillRect(sx, sy, cell + 1, cell + 1);
    // Faint wavelets on uncharted water.
    ctx.strokeStyle = 'rgba(190,245,255,0.5)';
    ctx.lineWidth = 1.6;
    const off = (tileHash(x, y, 5) * 14 + world.time * 7) % 22;
    ctx.beginPath();
    ctx.arc(sx + 8 + off, sy + cell * 0.62, 6, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
    return;
  }
  const silted = world.level.silt.has(i);
  ctx.fillStyle = silted ? '#d9a45b' : '#f7e3ae';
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
  ctx.strokeStyle = '#d99a16'; ctx.lineWidth = 5.6;
  ctx.beginPath(); ctx.arc(-7, 0, 8.5, 0, Math.PI * 2); ctx.stroke();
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
  // Beacon beam + EXIT sign: the goal reads at thumbnail size.
  ctx.save();
  const beam = ctx.createLinearGradient(sx, sy - cell * 2.4, sx, sy);
  beam.addColorStop(0, 'rgba(255,211,77,0)');
  beam.addColorStop(1, `rgba(255,211,77,${0.34 + pulse * 0.2})`);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(sx + cell * 0.32, sy + 4); ctx.lineTo(sx + cell * 0.68, sy + 4);
  ctx.lineTo(sx + cell * 0.95, sy - cell * 2.4); ctx.lineTo(sx + cell * 0.05, sy - cell * 2.4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a2d1e';
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2;
  const lw = 52, lx = sx + cell / 2 - lw / 2, ly = sy - 24 < PLAY.y + 4 ? sy + cell + 3 : sy - 24;
  ctx.beginPath(); ctx.roundRect(lx, ly, lw, 20, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd34d';
  ctx.font = '800 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('★ EXIT', sx + cell / 2, ly + 15);
  ctx.restore();
}

const GEM_COLOURS = [['#ff3d71', '#ffb3c9'], ['#12c98a', '#a7f3d0'], ['#7c5cff', '#d6ccff']];
function drawGem(ctx, gem, sx, sy, cell, time) {
  const bobY = Math.sin(time * 3.4 + gem.x * 1.3 + gem.y) * 2.6;
  const [deep, light] = GEM_COLOURS[gem.hue % 3];
  ctx.save();
  ctx.translate(sx + cell / 2, sy + cell / 2 + bobY);
  ctx.shadowColor = deep; ctx.shadowBlur = 11;
  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(8, -3); ctx.lineTo(0, 12); ctx.lineTo(-8, -3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(0, -11); ctx.lineTo(8, -3); ctx.lineTo(-8, -3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(-2.5, -5, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// The stone sentinel: big, grey-green, glowing eyes, a red ! when hunting.
function drawSentinel(ctx, sen, sx, sy, time) {
  const bob = Math.abs(Math.sin(sen.phase * 2)) * 2.2;
  ctx.save();
  ctx.translate(sx, sy - bob);
  ctx.fillStyle = 'rgba(4,20,16,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 19 + bob, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  const swing = Math.sin(sen.phase * 2) * 6;
  ctx.strokeStyle = '#3d4a42'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(-6 + swing, 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, 6); ctx.lineTo(6 - swing, 18); ctx.stroke();
  // Massive stone torso with carved sun disc.
  ctx.fillStyle = '#71857a';
  ctx.beginPath(); ctx.roundRect(-14, -14, 28, 24, 7); ctx.fill();
  ctx.strokeStyle = '#2e3d33'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#576d5e';
  ctx.beginPath(); ctx.roundRect(-14, -14, 28, 8, 7); ctx.fill();
  ctx.fillStyle = sen.alert ? '#ff3d71' : '#ffb340';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = sen.alert ? 14 : 7;
  ctx.beginPath(); ctx.arc(0, -1, 6, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2e3d33';
  ctx.beginPath(); ctx.arc(0, -1, 2.6, 0, Math.PI * 2); ctx.fill();
  // Arms like pillars.
  ctx.strokeStyle = '#4c5f52'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-14, -9); ctx.lineTo(-19, 6 + swing * 0.6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -9); ctx.lineTo(19, 6 - swing * 0.6); ctx.stroke();
  // Head: moss crown, glowing eyes, stone jaw.
  ctx.fillStyle = '#82997f';
  ctx.beginPath(); ctx.roundRect(-10, -30, 20, 17, 5); ctx.fill();
  ctx.strokeStyle = '#2e3d33'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#2e9e5b';
  ctx.beginPath(); ctx.ellipse(0, -30, 11, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath(); ctx.arc(-7, -32, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sen.alert ? '#ff2040' : '#ffd34d';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(-4.5, -22, 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(4.5, -22, 2.7, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2e3d33';
  ctx.fillRect(-5, -16.5, 10, 2.6);
  if (sen.alert) {
    const pulse = 1 + Math.sin(time * 8) * 0.16;
    ctx.translate(0, -44); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff2040';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('!', 0, 5.5);
  }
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
  ctx.fillStyle = '#0d3b34';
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

  // Breadcrumb trail already walked: proof of the run, drawn on the floor.
  if (world.trail && world.trail.length > 1) {
    ctx.fillStyle = 'rgba(255,93,71,0.75)';
    world.trail.forEach((p, i) => {
      if (i % 2) return;
      const s2 = tileToScreen(cam, p.x + 0.5, p.y + 0.5);
      ctx.beginPath(); ctx.arc(s2.x, s2.y, 3.2, 0, Math.PI * 2); ctx.fill();
    });
  }
  for (const gem of world.level.gems) {
    if (gem.taken || !world.explored.has(idx(maze, gem.x, gem.y))) continue;
    const s = tileToScreen(cam, gem.x, gem.y);
    drawGem(ctx, gem, s.x, s.y, cell, world.time);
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

  for (const sen of world.sentinels || []) {
    if (!world.explored.has(idx(maze, sen.x, sen.y))) continue;
    const s = tileToScreen(cam, sen.px + 0.5, sen.py + 0.5);
    drawSentinel(ctx, sen, s.x, s.y, world.time);
  }

  // The hero, bump offset and all.
  const hero = world.hero;
  let hx = hero.px + 0.5, hy = hero.py + 0.5;
  if (hero.bumpT > 0) { hx += hero.bumpDx * hero.bumpT * 0.55; hy += hero.bumpDy * hero.bumpT * 0.55; }
  const hs = tileToScreen(cam, hx, hy);
  if (!(world.invulnT > 0 && Math.sin(world.time * 18) > 0.2)) {
    drawCartographer(ctx, hs.x, hs.y - 4, 1.5, hero.facing, hero.walkPhase, world.time);
  }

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

  // Danger vignette: red pulse when a sentinel is close.
  if (world.phase === 'play' && world.danger <= 6) {
    const a = (0.16 + 0.1 * Math.sin(world.time * 7)) * (1 - world.danger / 8);
    const grad2 = ctx.createRadialGradient(PLAY.x + PLAY.w / 2, PLAY.y + PLAY.h / 2, PLAY.h * 0.34, PLAY.x + PLAY.w / 2, PLAY.y + PLAY.h / 2, PLAY.w * 0.62);
    grad2.addColorStop(0, 'rgba(255,32,64,0)');
    grad2.addColorStop(1, `rgba(255,32,64,${Math.max(0, a)})`);
    ctx.fillStyle = grad2;
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
  }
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
