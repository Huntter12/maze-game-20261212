// FLOODRING — Escape the Rising Ring. Boot, the frame loop, and
// composing the ring labyrinth + chart panel into the 1280x480 frame.
// ?shot= stages a deterministic mid-run state for screenshots; ?seed=
// reshuffles the rings.

import { drawHud, drawPanels } from './hud.js';
import { attachInput } from './input.js';
import { drawPlayfield } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, startDepth, updateWorld, VIEW } from './world.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261212;
const world = createWorld(seed);
const shot = params.get('shot');
if (shot) stageShot(world, shot);
attachInput(canvas, world);

// Exposed for headless play-tests: the real world, no test-only back
// doors in the rules themselves.
window.__game = { world, startDepth, stageShot };

function draw() {
  const grad = ctx.createRadialGradient(362, 240, 60, 362, 240, 820);
  grad.addColorStop(0, '#aee3ff');
  grad.addColorStop(0.55, '#5db9e8');
  grad.addColorStop(1, '#1b7fb8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Distant wave scallops on the sea around the disc.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const x = 30 + (i * 97) % 600;
    const y = 24 + ((i * 173) % 430);
    if (Math.hypot(x - 362, y - 240) < 268) continue;
    ctx.beginPath();
    ctx.arc(x, y, 16, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
  drawPlayfield(ctx, world);
  drawHud(ctx, world);
  drawPanels(ctx, world);
  const status = document.getElementById('status');
  if (status && !world.shotMode) {
    status.textContent = `Ring ${world.depth} of 5. Flood reaches the gate in ${Math.ceil(world.timeLeft)} seconds. Moves ${world.moves}. Keys ${world.keysHeld} of ${world.level.keys.length}. Hearts ${world.hearts}.`;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!world.shotMode) updateWorld(world, dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
