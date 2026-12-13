// Rendering the Tiltworks factory in isometric 3D: coral wall-blocks with
// lit tops and shaded sides on a cream checker floor, slate-grey where the
// map is still unfound, conveyor belts, oil slicks, keys, power cores,
// charge cells, patrol bots, a green EXIT portal — and the ROTATING
// PLATES outlined in violet and amber with big curved arrows and countdown
// badges, so the signature mechanic reads at thumbnail size. The route
// decision is dashed red, the trail behind is proof, danger pulses red.

import { idx } from './maze-gen.js';
import { tileHash } from './rng.js';
import { drawRobot } from './hero.js';
import { PLAY } from './world.js';

export const TW = 58; // iso tile width
export const TH = 29; // iso tile height
const WALL_H = 32;
export const PLATE_COLOURS = ['#7c5cff', '#ff9f1c'];
export const PLATE_NAMES = ['A', 'B'];

export function plateAt(world, x, y) {
  return world.level.plates.find(
    (p) => x >= p.x && x < p.x + p.size && y >= p.y && y < p.y + p.size,
  ) || null;
}

// Iso projection: tile (x, y) centre -> screen, given a camera offset.
export function isoPoint(cam, x, y) {
  return {
    x: cam.ox + (x - y) * (TW / 2),
    y: cam.oy + (x + y) * (TH / 2),
  };
}

export function cameraFor(world) {
  const { maze } = world.level;
  const heroIso = {
    x: (world.hero.px - world.hero.py) * (TW / 2),
    y: (world.hero.px + world.hero.py) * (TH / 2),
  };
  let ox = PLAY.x + PLAY.w / 2 - heroIso.x;
  let oy = PLAY.y + PLAY.h / 2 + 26 - heroIso.y;
  // Clamp so the factory floor never drifts far out of frame.
  const minX = -(maze.h - 1) * (TW / 2) - TW;
  const maxX = (maze.w - 1) * (TW / 2) + TW;
  const minY = -WALL_H - TH * 2;
  const maxY = (maze.w + maze.h - 2) * (TH / 2) + TH;
  ox = clampOffset(ox, PLAY.x, PLAY.x + PLAY.w, minX, maxX);
  oy = clampOffset(oy, PLAY.y, PLAY.y + PLAY.h, minY, maxY);
  if (world.shake > 0) {
    const m = world.shake * 8;
    ox += (Math.random() - 0.5) * m;
    oy += (Math.random() - 0.5) * m;
  }
  return { ox, oy };
}

function clampOffset(offset, viewMin, viewMax, worldMin, worldMax) {
  const span = worldMax - worldMin;
  const view = viewMax - viewMin;
  if (span <= view) return viewMin + (view - span) / 2 - worldMin;
  return Math.max(viewMax - worldMax, Math.min(viewMin - worldMin, offset));
}

export function screenToTile(world, px, py) {
  const cam = cameraFor(world);
  const a = (px - cam.ox) / (TW / 2);
  const b = (py - cam.oy) / (TH / 2);
  return { x: Math.round((a + b) / 2), y: Math.round((b - a) / 2) };
}

function diamond(ctx, cx, cy, w = TW, h = TH) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
}

function drawFloor(ctx, world, x, y, cx, cy, seen) {
  const plate = plateAt(world, x, y);
  const checker = (x + y) % 2 === 0;
  if (!seen) {
    ctx.fillStyle = checker ? '#8fa5b8' : '#7e96ab';
  } else if (plate) {
    ctx.fillStyle = plate.id === 0
      ? (checker ? '#e6dcff' : '#d8c9ff')
      : (checker ? '#ffe9c4' : '#ffdda6');
  } else {
    ctx.fillStyle = checker ? '#fdf3d8' : '#f6e5ba';
  }
  diamond(ctx, cx, cy);
  ctx.fill();
  ctx.strokeStyle = seen ? 'rgba(146,110,52,0.35)' : 'rgba(52,72,92,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (!seen) {
    // Unfound floor: a faint rivet cross, blueprint style.
    ctx.strokeStyle = 'rgba(230,240,248,0.35)';
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy); ctx.lineTo(cx + 5, cy);
    ctx.moveTo(cx, cy - 3); ctx.lineTo(cx, cy + 3);
    ctx.stroke();
    return;
  }
  const i = idx(world.level.maze, x, y);
  if (world.level.oil.has(i)) {
    // Glossy oil slick.
    ctx.fillStyle = 'rgba(38,34,52,0.88)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 1, 19, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(140,120,220,0.5)';
    ctx.beginPath(); ctx.ellipse(cx - 6, cy - 2, 8, 3, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(cx + 7, cy + 2, 3.4, 1.4, -0.3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawConveyor(ctx, belt, cx, cy, time) {
  // Dark belt inset with animated chevrons running the belt direction.
  ctx.fillStyle = '#33404f';
  diamond(ctx, cx, cy, TW - 10, TH - 5);
  ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 1.6; ctx.stroke();
  const dirx = (belt.dx - belt.dy) * 0.5;
  const diry = (belt.dx + belt.dy) * 0.25;
  const len = Math.hypot(dirx, diry) || 1;
  const ux = dirx / len, uy = diry / len;
  ctx.fillStyle = '#ffd34d';
  for (let k = -1; k <= 1; k++) {
    const off = k * 13 + ((time * 34) % 13) - 6;
    const px = cx + ux * off, py = cy + uy * off;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(uy, ux));
    ctx.beginPath();
    ctx.moveTo(-3.4, -5); ctx.lineTo(3.6, 0); ctx.lineTo(-3.4, 5); ctx.lineTo(-0.8, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawWall(ctx, world, x, y, cx, cy, seen) {
  const plate = plateAt(world, x, y);
  const top = cy - WALL_H;
  // Left and right faces, then the lit top: a solid coral block.
  ctx.fillStyle = seen ? '#c93a2e' : '#54687c';
  ctx.beginPath();
  ctx.moveTo(cx - TW / 2, cy); ctx.lineTo(cx, cy + TH / 2);
  ctx.lineTo(cx, top + TH / 2); ctx.lineTo(cx - TW / 2, top);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = seen ? '#a52c22' : '#43576b';
  ctx.beginPath();
  ctx.moveTo(cx + TW / 2, cy); ctx.lineTo(cx, cy + TH / 2);
  ctx.lineTo(cx, top + TH / 2); ctx.lineTo(cx + TW / 2, top);
  ctx.closePath(); ctx.fill();
  // Brick courses on the faces.
  ctx.strokeStyle = seen ? 'rgba(255,220,200,0.28)' : 'rgba(220,232,242,0.2)';
  ctx.lineWidth = 1.4;
  for (const f of [0.38, 0.68]) {
    const yy = cy - WALL_H * f;
    ctx.beginPath();
    ctx.moveTo(cx - TW / 2, yy); ctx.lineTo(cx, yy + TH / 2);
    ctx.lineTo(cx + TW / 2, yy);
    ctx.stroke();
  }
  ctx.fillStyle = seen ? (plate ? (plate.id === 0 ? '#6a4ae0' : '#e07f00') : '#ff6a55') : '#6d859c';
  diamond(ctx, cx, top);
  ctx.fill();
  ctx.strokeStyle = seen ? 'rgba(255,255,255,0.75)' : 'rgba(230,240,248,0.4)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Rivet studs on the top face.
  if (seen) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    const h = tileHash(x, y, 3);
    ctx.beginPath(); ctx.arc(cx - 12 + h * 8, top - 3, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 8 + h * 8, top + 3, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawKey(ctx, cx, cy, time) {
  const bobY = Math.sin(time * 3.2) * 3 - 14;
  ctx.fillStyle = 'rgba(46,32,18,0.3)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 3, 13, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(cx, cy + bobY);
  ctx.shadowColor = '#ffd34d'; ctx.shadowBlur = 14;
  ctx.strokeStyle = '#d99a16'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-8, 0, 9.5, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(17, 0); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(11, 8); ctx.moveTo(17, 0); ctx.lineTo(17, 10); ctx.stroke();
  ctx.restore();
}

function drawCore(ctx, cx, cy, time) {
  const bobY = Math.sin(time * 2.8 + cx) * 2.6 - 13;
  ctx.fillStyle = 'rgba(46,32,18,0.3)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 3, 12, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(cx, cy + bobY);
  ctx.shadowColor = '#35d3e8'; ctx.shadowBlur = 13;
  ctx.fillStyle = '#12839c';
  ctx.beginPath(); ctx.roundRect(-9, -12, 18, 24, 4); ctx.fill();
  ctx.fillStyle = '#bdf3fb';
  ctx.beginPath(); ctx.roundRect(-6, -9, 12, 18, 3); ctx.fill();
  ctx.fillStyle = '#35d3e8';
  ctx.fillRect(-4, -13.5, 8, 3.4);
  ctx.fillStyle = '#ffcf3d';
  ctx.beginPath();
  ctx.moveTo(2, -7); ctx.lineTo(-3.4, 1); ctx.lineTo(0.4, 1); ctx.lineTo(-2, 7.4);
  ctx.lineTo(3.6, -0.6); ctx.lineTo(0, -0.6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

const CELL_COLOURS = [['#ff3d71', '#ffb3c9'], ['#12c98a', '#a7f3d0'], ['#7c5cff', '#d6ccff']];
function drawCell(ctx, cell, cx, cy, time) {
  const bobY = Math.sin(time * 3.4 + cell.x * 1.3 + cell.y) * 3 - 12;
  const [deep, light] = CELL_COLOURS[cell.hue % 3];
  ctx.fillStyle = 'rgba(46,32,18,0.28)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 3, 10, 3.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(cx, cy + bobY);
  ctx.shadowColor = deep; ctx.shadowBlur = 12;
  ctx.fillStyle = deep;
  ctx.beginPath();
  ctx.moveTo(0, -13); ctx.lineTo(9.5, -3.4); ctx.lineTo(0, 14); ctx.lineTo(-9.5, -3.4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.moveTo(0, -13); ctx.lineTo(9.5, -3.4); ctx.lineTo(-9.5, -3.4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.arc(-3, -6, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawGate(ctx, gate, cx, cy, time) {
  ctx.save();
  // Steel frame standing on the tile.
  ctx.fillStyle = gate.open ? 'rgba(87,199,133,0.35)' : 'rgba(226,72,61,0.3)';
  diamond(ctx, cx, cy, TW - 6, TH - 3);
  ctx.fill();
  ctx.fillStyle = '#33404f';
  ctx.fillRect(cx - 21, cy - 44, 7, 46);
  ctx.fillRect(cx + 14, cy - 44, 7, 46);
  ctx.fillRect(cx - 23, cy - 50, 46, 8);
  ctx.fillStyle = '#ffd34d';
  for (const bx of [-17.5, 17.5]) {
    ctx.beginPath(); ctx.arc(cx + bx, cy - 46, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  if (!gate.open) {
    ctx.fillStyle = '#54687c';
    for (let i = 0; i < 4; i++) ctx.fillRect(cx - 12 + i * 7, cy - 42, 4.4, 42);
    ctx.fillStyle = '#ffd34d';
    ctx.fillRect(cx - 14, cy - 24, 28, 6);
    ctx.shadowColor = '#ffd34d'; ctx.shadowBlur = 10;
    ctx.fillRect(cx - 7, cy - 20, 14, 13);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#8a5d10'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy - 20, 6, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#5d3c1a';
    ctx.beginPath(); ctx.arc(cx, cy - 13.4, 2.6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#54687c';
    for (let i = 0; i < 4; i++) ctx.fillRect(cx - 12 + i * 7, cy - 42, 4.4, 11);
    ctx.strokeStyle = 'rgba(87,227,137,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 13, cy - 8 + Math.sin(time * 6) * 2);
    ctx.quadraticCurveTo(cx, cy - 16, cx + 13, cy - 8 + Math.cos(time * 6) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawExit(ctx, cx, cy, time) {
  const pulse = 0.5 + Math.sin(time * 3.4) * 0.5;
  ctx.save();
  // Glow pool + light shaft.
  const grad = ctx.createRadialGradient(cx, cy - 16, 4, cx, cy - 16, 86);
  grad.addColorStop(0, `rgba(87,227,137,${0.5 + pulse * 0.25})`);
  grad.addColorStop(1, 'rgba(87,227,137,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(cx - 90, cy - 104, 180, 130);
  // Portal arch.
  ctx.fillStyle = '#0e6b3c';
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 4); ctx.lineTo(cx - 20, cy - 34);
  ctx.quadraticCurveTo(cx, cy - 62, cx + 20, cy - 34);
  ctx.lineTo(cx + 20, cy + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1fae5f';
  ctx.beginPath();
  ctx.moveTo(cx - 15, cy + 4); ctx.lineTo(cx - 15, cy - 32);
  ctx.quadraticCurveTo(cx, cy - 55, cx + 15, cy - 32);
  ctx.lineTo(cx + 15, cy + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9ffe6';
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy + 4); ctx.lineTo(cx - 9, cy - 29);
  ctx.quadraticCurveTo(cx, cy - 47, cx + 9, cy - 29);
  ctx.lineTo(cx + 9, cy + 4); ctx.closePath(); ctx.fill();
  // Spinning star inside the portal.
  ctx.save();
  ctx.translate(cx, cy - 20);
  ctx.rotate(time * 0.9);
  ctx.fillStyle = '#0e6b3c';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -11); ctx.lineTo(3, 0); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // EXIT sign: the goal reads at thumbnail size.
  ctx.fillStyle = '#0e6b3c';
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(cx - 30, cy - 88, 60, 23, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('★ EXIT', cx, cy - 71.5);
  ctx.restore();
}

// The patrol bot: red dome, one angry eye, tank treads, a ! when hunting.
function drawBot(ctx, bot, cx, cy, time) {
  const bob = Math.abs(Math.sin(bot.phase * 2)) * 2;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.fillStyle = 'rgba(46,32,18,0.38)';
  ctx.beginPath(); ctx.ellipse(0, 15 + bob, 17, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  // Treads.
  ctx.fillStyle = '#26303c';
  ctx.beginPath(); ctx.roundRect(-17, 4, 34, 11, 5.5); ctx.fill();
  ctx.fillStyle = '#54687c';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-11 + i * 7.4 + ((bot.phase * 6) % 3.7), 9.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dome body.
  const grad = ctx.createLinearGradient(-16, -26, 16, 6);
  grad.addColorStop(0, '#ff7a5c');
  grad.addColorStop(1, '#d63c2a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-16, 5);
  ctx.quadraticCurveTo(-17, -22, 0, -25);
  ctx.quadraticCurveTo(17, -22, 16, 5);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8f2a20'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd34d';
  ctx.fillRect(-16, -2, 32, 4.6);
  // The eye.
  ctx.fillStyle = '#26303c';
  ctx.beginPath(); ctx.ellipse(0, -14, 9.5, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = bot.alert ? '#ff2040' : '#ffb340';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = bot.alert ? 15 : 8;
  ctx.beginPath(); ctx.arc(0, -14, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(1.6, -15.8, 1.4, 0, Math.PI * 2); ctx.fill();
  // Claw arms.
  const swing = Math.sin(bot.phase * 2) * 4;
  ctx.strokeStyle = '#8f2a20'; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-15, -8); ctx.lineTo(-22, 2 + swing); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(15, -8); ctx.lineTo(22, 2 - swing); ctx.stroke();
  ctx.fillStyle = '#26303c';
  ctx.beginPath(); ctx.arc(-22.5, 3 + swing, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(22.5, 3 - swing, 3.6, 0, Math.PI * 2); ctx.fill();
  // Siren.
  ctx.fillStyle = bot.alert && Math.sin(time * 9) > 0 ? '#ff2040' : '#ffb340';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.arc(0, -27, 4.2, Math.PI, 0); ctx.fill();
  ctx.shadowBlur = 0;
  if (bot.alert) {
    const pulse = 1 + Math.sin(time * 8) * 0.16;
    ctx.translate(0, -44); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff2040';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('!', 0, 6);
  }
  ctx.restore();
}

// Plate outline, corner bolts, curved arrow and countdown badge — drawn over
// the maze so the mechanic is unmissable, flashing white-red in the last 3 s.
function drawPlateOverlay(ctx, world, cam, plate) {
  const colour = PLATE_COLOURS[plate.id % 2];
  const corners = [
    isoPoint(cam, plate.x - 0.5, plate.y - 0.5),
    isoPoint(cam, plate.x + plate.size - 0.5, plate.y - 0.5),
    isoPoint(cam, plate.x + plate.size - 0.5, plate.y + plate.size - 0.5),
    isoPoint(cam, plate.x - 0.5, plate.y + plate.size - 0.5),
  ];
  const warn = world.phase === 'play' && world.rotateIn <= 3.05;
  const flash = warn && Math.sin(world.time * 10) > 0;
  const justTurned = world.rotateAnim > 0;
  ctx.save();
  ctx.beginPath();
  corners.forEach((c, i) => (i === 0 ? ctx.moveTo(c.x, c.y) : ctx.lineTo(c.x, c.y)));
  ctx.closePath();
  ctx.fillStyle = justTurned ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.05)';
  ctx.fill();
  ctx.strokeStyle = flash ? '#ff2040' : colour;
  ctx.lineWidth = warn || justTurned ? 5 : 3.6;
  ctx.setLineDash([13, 7]);
  ctx.lineDashOffset = -world.time * 30;
  ctx.stroke();
  ctx.setLineDash([]);
  // Corner bolts.
  for (const c of corners) {
    ctx.fillStyle = flash ? '#ff2040' : colour;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(c.x, c.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(c.x, c.y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  // Countdown badge floating over the plate's top corner.
  const top = corners[0];
  const secs = Math.max(0, Math.ceil(world.rotateIn));
  const label = warn ? `⟳ PLATE ${PLATE_NAMES[plate.id]} TURNS IN ${secs}!` : `⟳ PLATE ${PLATE_NAMES[plate.id]} · ${secs}s`;
  ctx.font = '800 15px Georgia, serif';
  const w = ctx.measureText(label).width + 26;
  const bx = Math.max(PLAY.x + 6, Math.min(PLAY.x + PLAY.w - w - 6, top.x - w / 2));
  const by = Math.max(PLAY.y + 50, top.y - 52);
  ctx.fillStyle = flash ? '#ff2040' : colour;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.roundRect(bx, by, w, 27, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(label, bx + w / 2, by + 19);
  ctx.restore();
}

function drawGear(ctx, cx, cy, r, angle, colour) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  for (let i = 0; i < 8; i++) {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-r * 0.16, -r * 1.18, r * 0.32, r * 0.42);
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawPlayfield(ctx, world) {
  const cam = cameraFor(world);
  const { maze, exit, gates, keys, cores, conveyors, plates } = world.level;
  ctx.save();
  ctx.beginPath();
  ctx.rect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
  ctx.clip();
  // Warm paper backdrop with a blueprint dot grid and slow factory gears.
  const grad = ctx.createLinearGradient(0, PLAY.y, 0, PLAY.y + PLAY.h);
  grad.addColorStop(0, '#f3e2bb');
  grad.addColorStop(1, '#e8cf9e');
  ctx.fillStyle = grad;
  ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
  ctx.fillStyle = 'rgba(146,110,52,0.3)';
  for (let gx = PLAY.x + 18; gx < PLAY.x + PLAY.w; gx += 36) {
    for (let gy = PLAY.y + 18; gy < PLAY.y + PLAY.h; gy += 36) {
      ctx.beginPath(); ctx.arc(gx, gy, 1.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  drawGear(ctx, PLAY.x + 66, PLAY.y + 62, 34, world.time * 0.22, 'rgba(180,132,62,0.35)');
  drawGear(ctx, PLAY.x + PLAY.w - 58, PLAY.y + PLAY.h - 52, 44, -world.time * 0.16, 'rgba(180,132,62,0.3)');

  // Floor pass (diamonds tile the plane; no sorting needed).
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    if (maze.tiles[idx(maze, x, y)] !== 1) continue;
    const c = isoPoint(cam, x, y);
    if (c.x < PLAY.x - TW || c.x > PLAY.x + PLAY.w + TW || c.y < PLAY.y - TH * 3 || c.y > PLAY.y + PLAY.h + TH * 2) continue;
    drawFloor(ctx, world, x, y, c.x, c.y, world.explored.has(idx(maze, x, y)));
  }
  for (const belt of conveyors.values()) {
    if (!world.explored.has(idx(maze, belt.x, belt.y))) continue;
    const c = isoPoint(cam, belt.x, belt.y);
    drawConveyor(ctx, belt, c.x, c.y, world.time);
  }

  // Trail breadcrumbs already driven.
  if (world.trail && world.trail.length > 1) {
    ctx.fillStyle = 'rgba(255,90,71,0.8)';
    world.trail.forEach((p, i) => {
      if (i % 2) return;
      const c = isoPoint(cam, p.x, p.y);
      ctx.beginPath(); ctx.arc(c.x, c.y, 3.4, 0, Math.PI * 2); ctx.fill();
    });
  }
  // Sorted pass: wall blocks and everything standing on the floor,
  // back-to-front so nearer blocks occlude farther ones correctly.
  const drawables = [];
  for (let y = 0; y < maze.h; y++) for (let x = 0; x < maze.w; x++) {
    if (maze.tiles[idx(maze, x, y)] === 1) continue;
    const c = isoPoint(cam, x, y);
    if (c.x < PLAY.x - TW || c.x > PLAY.x + PLAY.w + TW || c.y < PLAY.y - TH * 4 || c.y > PLAY.y + PLAY.h + TH * 3) continue;
    const seen = world.explored.has(idx(maze, x, y));
    drawables.push({ d: x + y, fn: () => drawWall(ctx, world, x, y, c.x, c.y, seen) });
  }
  for (const cell of world.level.gems) {
    if (cell.taken || !world.explored.has(idx(maze, cell.x, cell.y))) continue;
    const c = isoPoint(cam, cell.x, cell.y);
    drawables.push({ d: cell.x + cell.y + 0.1, fn: () => drawCell(ctx, cell, c.x, c.y, world.time) });
  }
  for (const core of cores) {
    if (core.taken || !world.explored.has(idx(maze, core.x, core.y))) continue;
    const c = isoPoint(cam, core.x, core.y);
    drawables.push({ d: core.x + core.y + 0.1, fn: () => drawCore(ctx, c.x, c.y, world.time) });
  }
  for (const key of keys) {
    if (key.taken || !world.explored.has(idx(maze, key.x, key.y))) continue;
    const c = isoPoint(cam, key.x, key.y);
    drawables.push({ d: key.x + key.y + 0.1, fn: () => drawKey(ctx, c.x, c.y, world.time) });
  }
  for (const gate of gates) {
    if (!world.explored.has(idx(maze, gate.x, gate.y))) continue;
    const c = isoPoint(cam, gate.x, gate.y);
    drawables.push({ d: gate.x + gate.y + 0.2, fn: () => drawGate(ctx, gate, c.x, c.y, world.time) });
  }
  if (world.explored.has(idx(maze, exit.x, exit.y))) {
    const c = isoPoint(cam, exit.x, exit.y);
    drawables.push({ d: exit.x + exit.y + 0.2, fn: () => drawExit(ctx, c.x, c.y, world.time) });
  }
  drawables.sort((a, b) => a.d - b.d);
  for (const item of drawables) item.fn();

  // Actors last, always fully visible over the wall blocks: the robot and
  // the hunting bots must read at a glance, never hide behind a wall.
  const hero = world.hero;
  let hx = hero.px, hy = hero.py;
  if (hero.bumpT > 0) { hx += hero.bumpDx * hero.bumpT * 0.55; hy += hero.bumpDy * hero.bumpT * 0.55; }
  const hc = isoPoint(cam, hx, hy);
  // Hero locator ring on the floor.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(hc.x, hc.y + 4, 24, 10, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(18,165,148,0.85)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(hc.x, hc.y + 4, 29, 12.5, 0, 0, Math.PI * 2); ctx.stroke();
  const actors = [];
  for (const bot of world.bots || []) {
    if (!world.explored.has(idx(maze, bot.x, bot.y))) continue;
    const c = isoPoint(cam, bot.px, bot.py);
    actors.push({ d: bot.px + bot.py, fn: () => drawBot(ctx, bot, c.x, c.y, world.time) });
  }
  actors.push({
    d: hx + hy + 0.1,
    fn: () => {
      if (!(world.invulnT > 0 && Math.sin(world.time * 18) > 0.2)) {
        drawRobot(ctx, hc.x, hc.y - 6, 1.62, hero.facing, hero.walkPhase, world.time);
      }
    },
  });
  actors.sort((a, b) => a.d - b.d);
  for (const actor of actors) actor.fn();

  // The dashed route ahead: the decision, drawn.
  if (world.route && world.route.length > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 8.5;
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -world.time * 30;
    ctx.lineCap = 'round';
    ctx.beginPath();
    world.route.forEach((p, i) => {
      const c = isoPoint(cam, p.x, p.y);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.strokeStyle = '#ff3d47';
    ctx.lineWidth = 5;
    ctx.setLineDash([10, 7]);
    ctx.lineDashOffset = -world.time * 30;
    ctx.lineCap = 'round';
    ctx.beginPath();
    world.route.forEach((p, i) => {
      const c = isoPoint(cam, p.x, p.y);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const target = world.route[world.route.length - 1];
    const ts = isoPoint(cam, target.x, target.y);
    ctx.fillStyle = '#ff3d47';
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(ts.x, ts.y - 16, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ts.x - 6.5, ts.y - 9); ctx.lineTo(ts.x + 6.5, ts.y - 9); ctx.lineTo(ts.x, ts.y + 3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(world.route.length - 1), ts.x, ts.y - 12);
  }


  // Scan-pulse ring, flattened to the iso plane.
  if (world.scanRing) {
    const c = isoPoint(cam, world.scanRing.x - 0.5, world.scanRing.y - 0.5);
    const t = world.scanRing.t / 1.1;
    ctx.strokeStyle = `rgba(18,131,156,${0.9 * (1 - t)})`;
    ctx.lineWidth = 7 * (1 - t) + 1.5;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 24 + t * TW * 5.2, 12 + t * TH * 5.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Particles.
  for (const p of world.particles) {
    const c = isoPoint(cam, p.x - 0.5, p.y - 0.5 - p.t * 0.4);
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.colour;
    ctx.beginPath(); ctx.arc(c.x, c.y, p.r * TW, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Plate overlays last: outline, bolts, countdown badge.
  for (const plate of plates) drawPlateOverlay(ctx, world, cam, plate);

  // Floaters.
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    const c = isoPoint(cam, f.x - 0.5, f.y - 0.5);
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.9);
    ctx.font = '800 17px Georgia, serif';
    ctx.strokeStyle = 'rgba(38,28,16,0.9)'; ctx.lineWidth = 4;
    const fy = c.y - 34 - f.t * 26;
    ctx.strokeText(f.text, c.x, fy);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, c.x, fy);
  }
  ctx.globalAlpha = 1;

  // Danger vignette when a patrol bot is close.
  if (world.phase === 'play' && world.danger <= 6) {
    const a = (0.2 + 0.12 * Math.sin(world.time * 7)) * (1 - world.danger / 8);
    const vg = ctx.createRadialGradient(
      PLAY.x + PLAY.w / 2, PLAY.y + PLAY.h / 2, PLAY.h * 0.34,
      PLAY.x + PLAY.w / 2, PLAY.y + PLAY.h / 2, PLAY.w * 0.62,
    );
    vg.addColorStop(0, 'rgba(255,32,64,0)');
    vg.addColorStop(1, `rgba(255,32,64,${Math.max(0, a)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
  }
  ctx.restore();

  // Playfield frame.
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
}
