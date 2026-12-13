// FLOODRING playfield: a bright sand-and-coral ring labyrinth under a
// rising blue flood. Thick navy walls, wide corridors, a huge diver,
// a giant golden EXIT gate at the centre — readable at thumbnail size.

import { cellId } from './polar-maze.js';
import { tileHash } from './rng.js';
import {
  DISC, cellCenter, floodRadius, heroInFlood, ringRadius, ringThickness, sectorAngle,
} from './world.js';

const WALL = '#173a5e';
const WALL_TOP = '#2b5d8f';
const FLOOR_A = '#f7e3b0';
const FLOOR_B = '#f2d492';
const EXPLORED = '#ffeec2';
const GEM_COLORS = ['#19c2d8', '#ff5d8f', '#7ee06b'];

function sectorPath(ctx, maze, r, s, inset = 0) {
  const th = ringThickness(maze);
  const r0 = DISC.rIn + r * th + inset;
  const r1 = DISC.rIn + (r + 1) * th - inset;
  const a0 = (s / maze.sectors) * Math.PI * 2 - Math.PI / 2;
  const a1 = ((s + 1) / maze.sectors) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.arc(DISC.cx, DISC.cy, r1, a0, a1);
  ctx.arc(DISC.cx, DISC.cy, r0, a1, a0, true);
  ctx.closePath();
}

function drawFloors(ctx, world) {
  const { maze } = world.level;
  // Sea bed under the whole disc.
  ctx.beginPath();
  ctx.arc(DISC.cx, DISC.cy, DISC.rOut + 10, 0, Math.PI * 2);
  ctx.fillStyle = '#0e4d7a';
  ctx.fill();
  for (let r = 0; r < maze.rings; r++) {
    for (let s = 0; s < maze.sectors; s++) {
      sectorPath(ctx, maze, r, s);
      const seen = world.explored.has(cellId(maze, r, s));
      ctx.fillStyle = seen ? EXPLORED : ((r + s) % 2 ? FLOOR_A : FLOOR_B);
      ctx.fill();
      // Shell speckles, stable per cell.
      if (tileHash(r, s, 7) > 0.62) {
        const c = cellCenter(maze, r, s);
        ctx.beginPath();
        ctx.arc(c.x + (tileHash(r, s, 8) - 0.5) * 12, c.y + (tileHash(r, s, 9) - 0.5) * 12, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(196,138,62,0.55)';
        ctx.fill();
      }
    }
  }
}

function drawTrailAndRoute(ctx, world) {
  const { maze } = world.level;
  // Ink trail: where the diver has swum, drawn as fat orange dots.
  ctx.fillStyle = 'rgba(255,122,26,0.85)';
  for (const cell of world.trail) {
    const c = cellCenter(maze, cell.r, cell.s);
    ctx.beginPath();
    ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Clicked route ahead.
  if (world.route.length) {
    ctx.strokeStyle = 'rgba(255,122,26,0.95)';
    ctx.lineWidth = 5;
    ctx.setLineDash([2, 9]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(world.hero.x, world.hero.y);
    for (const cell of world.route) {
      const c = cellCenter(maze, cell.r, cell.s);
      ctx.lineTo(c.x, c.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Sonar ping route: bright cyan line to key / gate.
  if (world.sonarT > 0 && world.sonarPath.length > 1) {
    ctx.strokeStyle = `rgba(0,229,255,${Math.min(1, world.sonarT)})`;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    world.sonarPath.forEach((cell, i) => {
      const c = cellCenter(maze, cell.r, cell.s);
      if (i === 0) ctx.moveTo(c.x, c.y); else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
  }
}

function drawWalls(ctx, world) {
  const { maze } = world.level;
  const th = ringThickness(maze);
  ctx.lineCap = 'round';
  // Arc walls between rings.
  for (let r = 0; r < maze.rings - 1; r++) {
    const rad = DISC.rIn + (r + 1) * th;
    for (let s = 0; s < maze.sectors; s++) {
      if (!maze.arc[r][s]) continue;
      const a0 = (s / maze.sectors) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((s + 1) / maze.sectors) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(DISC.cx, DISC.cy, rad, a0 - 0.012, a1 + 0.012);
      ctx.strokeStyle = WALL;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(DISC.cx, DISC.cy, rad - 2, a0, a1);
      ctx.strokeStyle = WALL_TOP;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
  }
  // Spoke walls between sectors.
  for (let r = 0; r < maze.rings; r++) {
    const r0 = DISC.rIn + r * th;
    const r1 = DISC.rIn + (r + 1) * th;
    for (let s = 0; s < maze.sectors; s++) {
      if (!maze.spoke[r][s]) continue;
      const a = ((s + 1) / maze.sectors) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(DISC.cx + Math.cos(a) * (r0 - 2), DISC.cy + Math.sin(a) * (r0 - 2));
      ctx.lineTo(DISC.cx + Math.cos(a) * (r1 + 2), DISC.cy + Math.sin(a) * (r1 + 2));
      ctx.strokeStyle = WALL;
      ctx.lineWidth = 8;
      ctx.stroke();
    }
  }
  // Outer shore ring and gate ring.
  ctx.beginPath();
  ctx.arc(DISC.cx, DISC.cy, DISC.rOut, 0, Math.PI * 2);
  ctx.strokeStyle = WALL;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(DISC.cx, DISC.cy, DISC.rIn, 0, Math.PI * 2);
  ctx.strokeStyle = world.gateOpen ? '#ffb300' : '#8a6d2f';
  ctx.lineWidth = 9;
  ctx.stroke();
}

function drawGate(ctx, world) {
  const pulse = 1 + Math.sin(world.time * 3.2) * 0.05;
  const rad = (DISC.rIn - 7) * pulse;
  const grad = ctx.createRadialGradient(DISC.cx, DISC.cy, 4, DISC.cx, DISC.cy, rad);
  if (world.gateOpen) {
    grad.addColorStop(0, '#fff7cc');
    grad.addColorStop(0.55, '#ffd23e');
    grad.addColorStop(1, '#ff8f00');
  } else {
    grad.addColorStop(0, '#ffe9a3');
    grad.addColorStop(1, '#c98f1b');
  }
  ctx.beginPath();
  ctx.arc(DISC.cx, DISC.cy, rad, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  // Gate bars while locked.
  if (!world.gateOpen) {
    ctx.strokeStyle = 'rgba(60,42,8,0.8)';
    ctx.lineWidth = 6;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(DISC.cx + i * 20, DISC.cy - rad + 8);
      ctx.lineTo(DISC.cx + i * 20, DISC.cy + rad - 8);
      ctx.stroke();
    }
  }
  ctx.fillStyle = world.gateOpen ? '#7a3c00' : '#fff3cf';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', DISC.cx, DISC.cy - 4);
  ctx.font = '800 13px system-ui, sans-serif';
  const need = world.level.keys.length - world.keysHeld;
  ctx.fillText(world.gateOpen ? 'SWIM IN!' : `${need} KEY${need === 1 ? '' : 'S'} TO OPEN`, DISC.cx, DISC.cy + 20);
  // Beacon rays when open.
  if (world.gateOpen) {
    ctx.save();
    ctx.translate(DISC.cx, DISC.cy);
    ctx.rotate(world.time * 0.7);
    ctx.fillStyle = 'rgba(255,210,62,0.35)';
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(DISC.rIn + 4, -7);
      ctx.lineTo(DISC.rIn + 34, 0);
      ctx.lineTo(DISC.rIn + 4, 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawItems(ctx, world) {
  const { maze } = world.level;
  for (const gem of world.level.gems) {
    if (gem.taken) continue;
    const c = cellCenter(maze, gem.r, gem.s);
    const bob = Math.sin(world.time * 4 + gem.r * 2 + gem.s) * 2;
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = GEM_COLORS[gem.hue];
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(-7, -7, 14, 14);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  for (const key of world.level.keys) {
    if (key.taken) continue;
    const c = cellCenter(maze, key.r, key.s);
    const bob = Math.sin(world.time * 3.4 + key.s) * 2.5;
    // Halo so the key reads across the disc.
    ctx.beginPath();
    ctx.arc(c.x, c.y + bob, 17 + Math.sin(world.time * 5) * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,210,62,0.4)';
    ctx.fill();
    ctx.save();
    ctx.translate(c.x, c.y + bob);
    ctx.rotate(-0.6);
    ctx.strokeStyle = '#b97a00';
    ctx.fillStyle = '#ffd23e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(-6, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, 0);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(11, 0); ctx.lineTo(11, 7);
    ctx.moveTo(16, 0); ctx.lineTo(16, 8);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFlood(ctx, world) {
  const fr = floodRadius(world);
  if (fr >= DISC.rOut + 4) return;
  // Water annulus from the flood front out to the shore.
  ctx.beginPath();
  ctx.arc(DISC.cx, DISC.cy, DISC.rOut + 8, 0, Math.PI * 2);
  ctx.arc(DISC.cx, DISC.cy, Math.max(0, fr), 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(0,119,204,0.36)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(DISC.cx, DISC.cy, DISC.rOut + 8, 0, Math.PI * 2);
  ctx.arc(DISC.cx, DISC.cy, Math.max(0, fr + 16), 0, Math.PI * 2, true);
  ctx.fillStyle = 'rgba(0,80,160,0.20)';
  ctx.fill();
  // Foam edge with wave scallops.
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    const wob = Math.sin(a * 18 + world.time * 6) * 3.5;
    const x = DISC.cx + Math.cos(a) * (fr + wob);
    const y = DISC.cy + Math.sin(a) * (fr + wob);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  // Bubbles in the flooded rings.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 26; i++) {
    const a = tileHash(i, 3, 21) * Math.PI * 2 + world.time * 0.05;
    const rad = fr + 12 + tileHash(i, 4, 22) * Math.max(4, DISC.rOut - fr - 16);
    if (rad > DISC.rOut + 4) continue;
    ctx.beginPath();
    ctx.arc(DISC.cx + Math.cos(a) * rad, DISC.cy + Math.sin(a) * rad, 2 + tileHash(i, 5, 23) * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Countdown ring hugging the disc: the budget, drawn huge.
  const frac = Math.max(0, world.timeLeft) / world.timeTotal;
  ctx.beginPath();
  ctx.arc(DISC.cx, DISC.cy, DISC.rOut + 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.strokeStyle = frac < 0.25 ? '#ff3b30' : '#00b7eb';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawEel(ctx, world, eel) {
  const t = world.time * 9 + eel.home.s;
  // Segmented serpent body trailing behind the head.
  for (let i = 5; i >= 1; i--) {
    const a = t - i * 0.7;
    const x = eel.x + Math.sin(a) * 5 - i * 7;
    const y = eel.y + Math.cos(a * 0.9) * 6;
    ctx.beginPath();
    ctx.arc(x, y, 10 - i * 1.1, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? '#1d9e57' : '#27c46b';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(eel.x, eel.y, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#27c46b';
  ctx.fill();
  ctx.strokeStyle = '#0d5c30';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Angry eyes + teeth.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(eel.x - 4, eel.y - 4, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(eel.x + 5, eel.y - 4, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(eel.x - 4, eel.y - 4, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(eel.x + 5, eel.y - 4, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(eel.x + i * 6 - 2.4, eel.y + 5);
    ctx.lineTo(eel.x + i * 6 + 2.4, eel.y + 5);
    ctx.lineTo(eel.x + i * 6, eel.y + 10);
    ctx.closePath();
    ctx.fill();
  }
  // Danger ribbon toward the diver when close.
  const d = Math.hypot(eel.x - world.hero.x, eel.y - world.hero.y);
  if (d < 150 && world.phase === 'play') {
    ctx.strokeStyle = 'rgba(255,59,48,0.75)';
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(eel.x, eel.y);
    ctx.lineTo(world.hero.x, world.hero.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawHero(ctx, world) {
  const { hero } = world;
  if (world.invulnT > 0 && Math.floor(world.time * 10) % 2 === 0 && world.phase === 'play') {
    ctx.globalAlpha = 0.45;
  }
  const bob = Math.sin(world.time * 6) * 1.6;
  ctx.save();
  ctx.translate(hero.x, hero.y + bob);
  ctx.scale(1.28, 1.28);
  // Wake ring.
  ctx.beginPath();
  ctx.arc(0, 4, 21 + Math.sin(world.time * 5) * 2, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Red suit body.
  ctx.beginPath();
  ctx.arc(0, 6, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#e63b2e';
  ctx.fill();
  ctx.strokeStyle = '#8f1d14';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Air tank.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.roundRect(-5, 8, 10, 15, 5);
  ctx.fill();
  ctx.strokeStyle = '#b97a00';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Brass diving helmet, huge.
  const grad = ctx.createRadialGradient(-6, -14, 3, 0, -8, 19);
  grad.addColorStop(0, '#ffe9a3');
  grad.addColorStop(1, '#d99a16');
  ctx.beginPath();
  ctx.arc(0, -8, 17, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 3.4;
  ctx.stroke();
  // Porthole face.
  ctx.beginPath();
  ctx.arc(0, -8, 10.5, 0, Math.PI * 2);
  ctx.fillStyle = '#bfe9ff';
  ctx.fill();
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.fillStyle = '#173a5e';
  const lookX = Math.cos(hero.face) * 2.6;
  const lookY = Math.sin(hero.face) * 2;
  ctx.beginPath(); ctx.arc(-3.6 + lookX, -10 + lookY, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3.6 + lookX, -10 + lookY, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#173a5e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(lookX, -5.4 + lookY, 3.6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Helmet bolts + lamp.
  ctx.fillStyle = '#8a5a00';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 14.6, -8 + Math.sin(a) * 14.6, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  // "YOU" tag so the hero is never lost at thumbnail size.
  ctx.font = '900 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = 'YOU';
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = '#e63b2e';
  ctx.beginPath();
  ctx.roundRect(hero.x - w / 2, hero.y - 52, w, 17, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(label, hero.x, hero.y - 39.5);
}

export function drawPlayfield(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 7, (Math.random() - 0.5) * 7);
  }
  drawFloors(ctx, world);
  drawGate(ctx, world);
  drawItems(ctx, world);
  drawWalls(ctx, world);
  drawFlood(ctx, world);
  drawTrailAndRoute(ctx, world);
  for (const eel of world.eels) drawEel(ctx, world, eel);
  drawHero(ctx, world);
  // Score popups.
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const rp of world.ripples) {
    ctx.fillStyle = `rgba(255,122,26,${1 - rp.t})`;
    ctx.fillText(rp.label, rp.x, rp.y - 30 - rp.t * 26);
  }
  ctx.restore();
  if (heroInFlood(world) && world.phase === 'play') {
    ctx.fillStyle = 'rgba(255,59,48,0.92)';
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('IN THE FLOOD — SWIM INWARD!', DISC.cx, 34);
  }
}

// Which cell is under a screen point (for mouse waypoints), or null.
export function cellAtPoint(world, x, y) {
  const { maze } = world.level;
  const dx = x - DISC.cx, dy = y - DISC.cy;
  const rad = Math.hypot(dx, dy);
  if (rad < DISC.rIn || rad > DISC.rOut) return null;
  const th = ringThickness(maze);
  const r = Math.min(maze.rings - 1, Math.floor((rad - DISC.rIn) / th));
  let a = Math.atan2(dy, dx) + Math.PI / 2;
  if (a < 0) a += Math.PI * 2;
  const s = Math.floor((a / (Math.PI * 2)) * maze.sectors) % maze.sectors;
  return { r, s };
}

export { ringRadius, sectorAngle };
