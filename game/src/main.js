// TILTWORKS — The Rotating Maze. Boot, the frame loop, and composing the
// isometric factory floor + map panel + HUD into the 1280x480 frame.
// ?shot= stages a deterministic mid-run state for screenshots; ?seed=
// reshuffles the factory.

import { drawChartPanel } from './chart-map.js';
import { drawHud, drawPanels } from './hud.js';
import { attachInput } from './input.js';
import { drawPlayfield } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, PANEL, startDepth, updateWorld, VIEW } from './world.js';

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

// Exposed for headless play-tests: the real world, no test-only back doors
// in the rules themselves.
window.__game = { world, startDepth, stageShot };

function draw() {
  // Warm paper backdrop behind the factory floor and map panel.
  const grad = ctx.createRadialGradient(450, 230, 80, 450, 230, 780);
  grad.addColorStop(0, '#f7ead0');
  grad.addColorStop(1, '#e3c896');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  drawPlayfield(ctx, world);
  drawChartPanel(ctx, world, PANEL);
  drawHud(ctx, world);
  drawPanels(ctx, world);
  const status = document.getElementById('status');
  if (status && !world.shotMode) {
    status.textContent = `Level ${world.depth} of 5. Time ${Math.ceil(world.timeLeft)} seconds. Moves ${world.moves}. Keys ${world.keysHeld}. Plates turn in ${Math.ceil(world.rotateIn)} seconds.`;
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
