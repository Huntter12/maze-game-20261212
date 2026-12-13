// HUD and panels: big readable numbers first — level, clock, moves, keys,
// cores, map %, scans, par, score, hearts, stamina — plus the signature
// PLATE COUNTDOWN pill (SPACE turns the maze), the objective ribbon, the
// danger ribbon, banners, and title / cleared / champion / failed panels.
// Bright cream and ink, coral and violet: a factory control panel.

import { chartPercent, roundRect } from './chart-map.js';
import { formatClock, PLAY, VIEW } from './world.js';

const INK = '#26303c';
const MUTED = '#7a5a30';

function hudStat(ctx, x, label, value, colour = INK, valueSize = 24) {
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = '800 10.5px Georgia, serif';
  ctx.fillText(label, x, 19);
  ctx.fillStyle = colour;
  ctx.font = `800 ${valueSize}px Georgia, serif`;
  ctx.fillText(value, x, 45);
}

export function drawHud(ctx, world) {
  ctx.fillStyle = '#fdf6e0';
  ctx.fillRect(0, 0, VIEW.w, VIEW.hudH);
  ctx.fillStyle = '#ff5a47';
  ctx.fillRect(0, VIEW.hudH - 3, VIEW.w, 3);

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '800 22px Georgia, serif';
  ctx.fillText('⟳ TILTWORKS', 14, 27);
  ctx.fillStyle = '#7c5cff';
  ctx.font = '800 12.5px Georgia, serif';
  ctx.fillText('The Rotating Maze', 14, 46);

  hudStat(ctx, 196, 'LEVEL', `${world.depth} / 5`);
  const low = world.timeLeft <= 20 && world.phase === 'play';
  const clockColour = low ? (Math.sin(world.time * 7) > 0 ? '#ff2040' : '#ff7a90') : '#12839c';
  hudStat(ctx, 272, 'TIME LEFT', formatClock(world.timeLeft), clockColour, 27);
  hudStat(ctx, 392, 'MOVES', String(world.moves));

  // Keys as little brass glyphs.
  ctx.fillStyle = MUTED;
  ctx.font = '800 10.5px Georgia, serif';
  ctx.fillText('KEYS', 468, 19);
  for (let i = 0; i < Math.max(1, world.keysHeld); i++) {
    const kx = 477 + i * 30, ky = 36;
    ctx.strokeStyle = world.keysHeld > i ? '#d99a16' : 'rgba(217,154,22,0.3)';
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(kx - 5, ky, 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + 13, ky); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kx + 9, ky); ctx.lineTo(kx + 9, ky + 6); ctx.moveTo(kx + 13, ky); ctx.lineTo(kx + 13, ky + 7); ctx.stroke();
  }
  hudStat(ctx, 548, 'CORES', `${world.coresGot} / ${world.level.cores.length}`, '#12839c');
  hudStat(ctx, 640, 'MAP FOUND', `${chartPercent(world)}%`, '#b06a12');

  // Scan pulses as cyan rings.
  ctx.fillStyle = MUTED;
  ctx.font = '800 10.5px Georgia, serif';
  ctx.fillText('SCANS (F)', 742, 19);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i < world.scans ? '#12839c' : 'rgba(18,131,156,0.25)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(750 + i * 20, 37, 6.4, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = i < world.scans ? '#35d3e8' : 'rgba(53,211,232,0.2)';
    ctx.beginPath(); ctx.arc(750 + i * 20, 37, 2.6, 0, Math.PI * 2); ctx.fill();
  }

  // THE PLATE COUNTDOWN: the signature mechanic, always on screen.
  const warn = world.phase === 'play' && world.rotateIn <= 3.05;
  const pillX = 822, pillW = 196;
  ctx.fillStyle = warn && Math.sin(world.time * 10) > 0 ? '#ff2040' : '#7c5cff';
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  roundRect(ctx, pillX, 7, pillW, 42, 11); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '800 11px Georgia, serif';
  ctx.fillText(world.rotateCooldown > 0 ? 'PLATES TURNING… COOLDOWN' : 'SPACE = TURN THE PLATES', pillX + pillW / 2, 22);
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText(`⟳ ${Math.max(0, world.rotateIn).toFixed(1)}s`, pillX + pillW / 2, 44);
  ctx.textAlign = 'left';

  hudStat(ctx, 1036, `PAR ${formatClock(world.level.parTime)} · ${world.level.parMoves}mv`,
    `◆ ${world.gemsGot}/${world.level.gems.length}`, '#ff3d71', 23);
  ctx.font = '800 19px Georgia, serif';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < world.hearts ? '#ff2040' : 'rgba(255,32,64,0.22)';
    ctx.fillText('♥', 1118 + i * 21, 45);
  }
  hudStat(ctx, 1188, 'SCORE', String(world.score), '#b06a12', 21);
  // Sprint stamina bar under the score.
  ctx.fillStyle = 'rgba(38,48,60,0.18)';
  ctx.fillRect(1188, 48, 76, 6);
  ctx.fillStyle = world.stamina > 0.25 ? '#1fae5f' : '#ff7a90';
  ctx.fillRect(1188, 48, 76 * Math.max(0, Math.min(1, world.stamina)), 6);

  // Objective ribbon across the top of the playfield.
  if (world.phase === 'play' && world.messageT > 0 && world.message) {
    ctx.fillStyle = 'rgba(38,48,60,0.9)';
    roundRect(ctx, PLAY.x + 10, PLAY.y + 10, Math.min(PLAY.w - 20, 34 + world.message.length * 7.3), 31, 9);
    ctx.fill();
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '700 14.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`▸ ${world.message}`, PLAY.x + 23, PLAY.y + 31);
  }

  if (world.phase === 'play' && world.danger <= 5 && !world.banner) {
    ctx.fillStyle = Math.sin(world.time * 8) > 0 ? 'rgba(200,16,48,0.95)' : 'rgba(150,8,36,0.95)';
    roundRect(ctx, PLAY.x + PLAY.w / 2 - 205, PLAY.y + PLAY.h - 46, 410, 34, 10); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 17.5px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(`⚠ PATROL BOT ${world.danger} TILES AWAY — RUN!`, PLAY.x + PLAY.w / 2, PLAY.y + PLAY.h - 23);
  }

  // Big centre banner (gate open, plate turn, time warning).
  if (world.banner) {
    const t = world.banner.t;
    const alpha = Math.min(1, t * 5) * (t > 2.9 ? Math.max(0, (3.4 - t) * 2) : 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = 566, bh = world.banner.sub ? 82 : 62;
    const bx = PLAY.x + (PLAY.w - bw) / 2, by = PLAY.y + 48;
    ctx.fillStyle = 'rgba(253,246,224,0.96)';
    roundRect(ctx, bx, by, bw, bh, 15); ctx.fill();
    ctx.strokeStyle = '#7c5cff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = '800 29px Georgia, serif';
    ctx.fillText(world.banner.text, bx + bw / 2, by + 41);
    if (world.banner.sub) {
      ctx.fillStyle = MUTED;
      ctx.font = '700 15.5px Georgia, serif';
      ctx.fillText(world.banner.sub, bx + bw / 2, by + 68);
    }
    ctx.restore();
  }
}

function panel(ctx, w, h) {
  const x = PLAY.x + (PLAY.w - w) / 2;
  const y = PLAY.y + (PLAY.h - h) / 2;
  ctx.fillStyle = 'rgba(253,246,224,0.97)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#ff5a47'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(124,92,255,0.55)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 13); ctx.stroke();
  return { x, y, w, h };
}

export function drawPanels(ctx, world) {
  ctx.textAlign = 'center';
  if (world.phase === 'title') {
    ctx.fillStyle = 'rgba(62,42,18,0.45)';
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
    const p = panel(ctx, 660, 336);
    ctx.fillStyle = INK;
    ctx.font = '800 48px Georgia, serif';
    ctx.fillText('⟳ TILTWORKS', p.x + p.w / 2, p.y + 68);
    ctx.fillStyle = '#7c5cff';
    ctx.font = 'italic 800 20px Georgia, serif';
    ctx.fillText('— The Rotating Maze —', p.x + p.w / 2, p.y + 98);
    ctx.fillStyle = INK;
    ctx.font = '600 16.5px Georgia, serif';
    const lines = [
      'Whole sections of this maze TURN 90° on a countdown —',
      'corridors, keys and patrol bots ride the plates round.',
      'Grab keys, unlock gates, hoard cores and charge cells,',
      'and reach the green EXIT before the clock runs out.',
      '',
      'WASD / arrows drive · SHIFT sprints · click = route',
      'SPACE turns the plates NOW · F fires a scan pulse',
      'Oil slows you · a bot touch costs a heart. 5 levels, ★★★ each.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, p.x + p.w / 2, p.y + 134 + i * 23));
    ctx.fillStyle = Math.sin(world.time * 4) > -0.3 ? '#12839c' : '#7fb6c4';
    ctx.font = '800 21px Georgia, serif';
    ctx.fillText('Press ENTER to start the factory', p.x + p.w / 2, p.y + p.h - 26);
    return;
  }
  if (world.phase === 'paused') {
    const p = panel(ctx, 440, 176);
    ctx.fillStyle = INK;
    ctx.font = '800 40px Georgia, serif';
    ctx.fillText('PAUSED', p.x + p.w / 2, p.y + 70);
    ctx.fillStyle = MUTED;
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText('The plates hold their breath. For now.', p.x + p.w / 2, p.y + 104);
    ctx.fillText('P or Esc to resume · R to retry the level', p.x + p.w / 2, p.y + 134);
    return;
  }
  if (world.phase === 'failed') {
    ctx.fillStyle = 'rgba(120,30,20,0.35)';
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
    const p = panel(ctx, 580, 254);
    ctx.fillStyle = '#c9184a';
    ctx.font = '800 41px Georgia, serif';
    ctx.fillText(world.hearts <= 0 ? 'THE BOTS GOT YOU' : 'TIME RAN OUT', p.x + p.w / 2, p.y + 74);
    ctx.fillStyle = INK;
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText(`Level ${world.depth} ended at ${world.moves} moves, map ${chartPercent(world)}% found, ${world.gemsGot} cells, ${world.rotations} plate turns.`, p.x + p.w / 2, p.y + 116);
    ctx.fillText('The maze is still turning in there. One more run.', p.x + p.w / 2, p.y + 144);
    ctx.fillStyle = '#12839c';
    ctx.font = '800 20px Georgia, serif';
    ctx.fillText('Press R to retry this level', p.x + p.w / 2, p.y + 200);
    return;
  }
  if (world.phase === 'level-complete' || world.phase === 'champion') {
    const r = world.lastDepthResult;
    const champion = world.phase === 'champion';
    const p = panel(ctx, 620, champion ? 336 : 306);
    ctx.fillStyle = INK;
    ctx.font = '800 43px Georgia, serif';
    ctx.fillText(champion ? '⟳ FACTORY MASTERED ⟳' : `LEVEL ${r.depth} CLEARED!`, p.x + p.w / 2, p.y + 64);
    ctx.fillStyle = '#7c5cff';
    ctx.font = 'italic 700 17.5px Georgia, serif';
    ctx.fillText(champion ? 'Every plate out-turned. The Tiltworks is yours.' : world.level.cfg.name, p.x + p.w / 2, p.y + 94);
    ctx.fillStyle = INK;
    ctx.font = '700 19px Georgia, serif';
    const rows = champion
      ? [
          `Total time  ${formatClock(world.totalTime)}      Total moves  ${world.totalMoves}`,
          `Power cores  ${world.totalCores} / 30      Final score  ${world.score}`,
          `Level 5: ${formatClock(r.time)} · ${r.moves} moves · cells ${r.gems}/${r.gemsTotal} · ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}`,
        ]
      : [
          `Time  ${formatClock(r.time)}   ·   Moves  ${r.moves}   ·   Cells  ${r.gems} / ${r.gemsTotal}   ·   ♥ ${r.hearts}`,
          `Par  ${formatClock(r.parTime)} · ${r.parMoves} moves — ${r.beatPar ? 'PAR BEATEN ★' : 'par stands, for now'}   ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}`,
          `Level score  +${r.gained}      Running score  ${world.score}`,
        ];
    rows.forEach((row, i) => ctx.fillText(row, p.x + p.w / 2, p.y + 140 + i * 33));
    for (let i = 1; i <= 5; i++) {
      const px = p.x + p.w / 2 + (i - 3) * 46, py = p.y + 140 + rows.length * 33 + 8;
      ctx.fillStyle = i <= world.depth ? '#ff5a47' : 'rgba(255,90,71,0.25)';
      ctx.beginPath(); ctx.arc(px, py, 11.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 13px Georgia, serif';
      ctx.fillText(String(i), px, py + 4.5);
    }
    ctx.fillStyle = '#12839c';
    ctx.font = '800 20px Georgia, serif';
    ctx.fillText(champion ? 'Press ENTER to run the factory again' : `Press ENTER for Level ${world.depth + 1}`, p.x + p.w / 2, p.y + p.h - 28);
  }
}
