// Keyboard and mouse: arrows/WASD swim in screen direction (held keys
// keep swimming), clicking a corridor plots a route, F fires sonar,
// Shift sprints, P pauses, R retries, M mutes, 1-5 revisit rings.

import { cellAtPoint } from './render.js';
import { fireSonar, setWaypoint, startDepth, stepInDirection } from './world.js';
import { isMuted, setMuted } from './audio.js';

const KEY_DIRS = {
  ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
};

export function attachInput(canvas, world) {
  const toGameCoords = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (code === 'ShiftLeft' || code === 'ShiftRight') world.shiftHeld = true;
    if (KEY_DIRS[code] || code === 'Space') event.preventDefault();
    if (world.shotMode) return;

    if (world.phase === 'title') {
      if (code === 'Enter' || code === 'Space') startDepth(world, 1);
      return;
    }
    if (world.phase === 'level-complete') {
      if (code === 'Enter' || code === 'Space') startDepth(world, world.depth + 1);
      return;
    }
    if (world.phase === 'champion') {
      if (code === 'Enter' || code === 'Space') {
        world.score = 0; world.totalTime = 0; world.totalMoves = 0; world.totalGems = 0;
        startDepth(world, 1);
      }
      return;
    }
    if (world.phase === 'failed') {
      if (code === 'KeyR' || code === 'Enter') startDepth(world, world.depth);
      return;
    }
    if (code === 'KeyP') {
      world.phase = world.phase === 'paused' ? 'play' : 'paused';
      return;
    }
    if (world.phase !== 'play') return;
    if (KEY_DIRS[code]) { world.held = KEY_DIRS[code]; stepInDirection(world, KEY_DIRS[code].x, KEY_DIRS[code].y); }
    else if (code === 'KeyF') fireSonar(world);
    else if (code === 'KeyR') startDepth(world, world.depth);
    else if (code === 'KeyM') setMuted(!isMuted());
    else if (/^Digit[1-5]$/.test(code)) {
      const depth = Number(code.slice(5));
      if (depth <= world.unlocked) startDepth(world, depth);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') world.shiftHeld = false;
    const dir = KEY_DIRS[event.code];
    if (dir && world.held === dir) world.held = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (world.shotMode) return;
    if (world.phase === 'title') { startDepth(world, 1); return; }
    if (world.phase !== 'play') return;
    const p = toGameCoords(event);
    const cell = cellAtPoint(world, p.x, p.y);
    if (cell) setWaypoint(world, cell.r, cell.s);
  });
}
