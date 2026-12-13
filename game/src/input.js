// Keyboard and mouse: WASD/arrows drive (any key cancels the route),
// SPACE turns the rotating plates NOW, F fires a scan pulse, clicking a
// found corridor or the map panel sets the waypoint, R retries, P pauses,
// 1-5 revisit unlocked levels.

import { chartTileAt } from './chart-map.js';
import { clearRoute, setWaypoint } from './route-ink.js';
import { screenToTile } from './render.js';
import { fireScan, PANEL, PLAY, rotatePlates, startDepth } from './world.js';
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
        world.score = 0; world.totalTime = 0; world.totalMoves = 0; world.totalCores = 0;
        startDepth(world, 1);
      }
      return;
    }
    if (world.phase === 'failed') {
      if (code === 'KeyR' || code === 'Enter') startDepth(world, world.depth);
      return;
    }
    if (code === 'KeyP' || code === 'Escape') {
      world.phase = world.phase === 'paused' ? 'play' : 'paused';
      return;
    }
    if (world.phase !== 'play') return;
    if (code === 'KeyR') { startDepth(world, world.depth); return; }
    if (code === 'KeyM') { setMuted(!isMuted()); return; }
    if (code === 'Space') { rotatePlates(world, true); return; }
    if (code === 'KeyF') { fireScan(world); return; }
    if (/^Digit[1-5]$/.test(code)) {
      const depth = Number(code.slice(5));
      if (depth <= world.unlocked && depth !== world.depth) startDepth(world, depth);
      return;
    }
    const dir = KEY_DIRS[code];
    if (dir) {
      clearRoute(world); // taking the wheel cancels the plotted route
      if (!world.held.some((d) => d.x === dir.x && d.y === dir.y)) world.held.push(dir);
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') world.shiftHeld = false;
    const dir = KEY_DIRS[event.code];
    if (dir) world.held = world.held.filter((d) => !(d.x === dir.x && d.y === dir.y));
  });
  window.addEventListener('blur', () => { world.held = []; world.shiftHeld = false; });

  canvas.addEventListener('pointerdown', (event) => {
    if (world.shotMode || world.phase !== 'play') return;
    const p = toGameCoords(event);
    let tile = null;
    if (p.x >= PANEL.x && p.x <= PANEL.x + PANEL.w && p.y >= PANEL.y && p.y <= PANEL.y + PANEL.h) {
      tile = chartTileAt(world, PANEL, p.x, p.y);
    } else if (p.x >= PLAY.x && p.x <= PLAY.x + PLAY.w && p.y >= PLAY.y && p.y <= PLAY.y + PLAY.h) {
      tile = screenToTile(world, p.x, p.y);
    }
    if (tile) setWaypoint(world, tile);
  });
}
