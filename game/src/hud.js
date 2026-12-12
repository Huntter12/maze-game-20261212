// HUD and panels: big readable numbers first — depth, tide clock, moves,
// keys, fragments, chart %, flares and par — plus the objective ribbon, the
// sluice banner, and the title / depth-complete / atlas / drowned panels.

import { chartPercent, roundRect } from './chart-map.js';
import { formatClock, PLAY, VIEW } from './world.js';

function hudStat(ctx, x, label, value, colour = '#f6ecd2', valueSize = 24) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fb4c7';
  ctx.font = '700 10.5px Georgia, serif';
  ctx.fillText(label, x, 19);
  ctx.fillStyle = colour;
  ctx.font = `800 ${valueSize}px Georgia, serif`;
  ctx.fillText(value, x, 45);
  return x + Math.max(ctx.measureText(value).width, ctx.measureText(label).width) + 26;
}

export function drawHud(ctx, world) {
  ctx.fillStyle = '#0b1830';
  ctx.fillRect(0, 0, VIEW.w, VIEW.hudH);
  ctx.fillStyle = '#c9a24d';
  ctx.fillRect(0, VIEW.hudH - 2, VIEW.w, 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText('CHART & CURRENT', 14, 26);
  ctx.fillStyle = '#9fc6d8';
  ctx.font = '600 12px Georgia, serif';
  ctx.fillText('The Drowned Atlas', 14, 45);

  // Fixed columns: labels and values can never collide, whatever the numbers.
  hudStat(ctx, 246, 'DEPTH', `${world.depth} / 5`);
  const low = world.tideLeft <= 20 && world.phase === 'play';
  const tideColour = low ? (Math.sin(world.time * 7) > 0 ? '#ff3d71' : '#ff8fab') : '#7ee8f7';
  hudStat(ctx, 324, 'TIDE LEFT', formatClock(world.tideLeft), tideColour, 27);
  hudStat(ctx, 440, 'MOVES', String(world.moves));
  let x = 516;
  // Keys as little brass glyphs.
  ctx.fillStyle = '#8fb4c7';
  ctx.font = '700 10.5px Georgia, serif';
  ctx.fillText('SLUICE KEYS', x, 19);
  for (let i = 0; i < Math.max(1, world.keysHeld); i++) {
    const kx = x + 9 + i * 30, ky = 36;
    ctx.strokeStyle = world.keysHeld > i ? '#ffd34d' : 'rgba(255,211,77,0.3)';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(kx - 5, ky, 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + 13, ky); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kx + 9, ky); ctx.lineTo(kx + 9, ky + 6); ctx.moveTo(kx + 13, ky); ctx.lineTo(kx + 13, ky + 7); ctx.stroke();
  }
  x = 612;
  hudStat(ctx, x, 'FRAGMENTS', `${world.fragmentsGot} / ${world.level.fragments.length}`, '#35d3e8');
  x = 718;
  hudStat(ctx, x, 'CHART INKED', `${chartPercent(world)}%`, '#f3d98b');
  x = 828;
  // Flares as ink drops.
  ctx.fillStyle = '#8fb4c7';
  ctx.font = '700 10.5px Georgia, serif';
  ctx.fillText('INK-BURSTS', x, 19);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < world.flares ? '#35d3e8' : 'rgba(53,211,232,0.22)';
    ctx.beginPath();
    ctx.arc(x + 8 + i * 20, 37, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  hudStat(ctx, 922, 'PAR', `${formatClock(world.level.parTime)} · ${world.level.parMoves} mv`, '#cfe3ee', 18);
  hudStat(ctx, 1086, 'SCORE', String(world.score), '#ffd34d');

  // Objective ribbon across the top of the playfield.
  if (world.phase === 'play' && world.messageT > 0 && world.message) {
    ctx.fillStyle = 'rgba(7,20,38,0.82)';
    roundRect(ctx, PLAY.x + 10, PLAY.y + 10, Math.min(PLAY.w - 20, 30 + world.message.length * 7.1), 30, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,77,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '700 14.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`▸ ${world.message}`, PLAY.x + 22, PLAY.y + 30);
  }

  // Big centre banner (sluice open, tide surge).
  if (world.banner) {
    const t = world.banner.t;
    const alpha = Math.min(1, t * 5) * (t > 2.9 ? Math.max(0, (3.4 - t) * 2) : 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = 600, bh = world.banner.sub ? 80 : 60;
    const bx = PLAY.x + (PLAY.w - bw) / 2, by = PLAY.y + 46;
    ctx.fillStyle = 'rgba(7,20,38,0.88)';
    roundRect(ctx, bx, by, bw, bh, 14); ctx.fill();
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd34d';
    ctx.font = '800 30px Georgia, serif';
    ctx.fillText(world.banner.text, bx + bw / 2, by + 40);
    if (world.banner.sub) {
      ctx.fillStyle = '#d7e6ef';
      ctx.font = '600 15px Georgia, serif';
      ctx.fillText(world.banner.sub, bx + bw / 2, by + 66);
    }
    ctx.restore();
  }
}

function panel(ctx, w, h) {
  const x = PLAY.x + (PLAY.w - w) / 2;
  const y = PLAY.y + (PLAY.h - h) / 2;
  ctx.fillStyle = 'rgba(7,20,38,0.90)';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(201,162,77,0.45)'; ctx.lineWidth = 1.2;
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 13); ctx.stroke();
  return { x, y, w, h };
}

export function drawPanels(ctx, world) {
  ctx.textAlign = 'center';
  if (world.phase === 'title') {
    ctx.fillStyle = 'rgba(4,12,26,0.55)';
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
    const p = panel(ctx, 640, 330);
    ctx.fillStyle = '#ffd34d';
    ctx.font = '800 46px Georgia, serif';
    ctx.fillText('CHART & CURRENT', p.x + p.w / 2, p.y + 66);
    ctx.fillStyle = '#9fc6d8';
    ctx.font = 'italic 600 19px Georgia, serif';
    ctx.fillText('— The Drowned Atlas —', p.x + p.w / 2, p.y + 96);
    ctx.fillStyle = '#eef4f8';
    ctx.font = '600 16.5px Georgia, serif';
    const lines = [
      'You are the tide-cartographer. Wade the flooded archive,',
      'ink the chart as you go, find brass keys, open the sluice',
      'gates, ride the currents — and reach the golden Astrolabe',
      'Door before the tide timer drowns the run.',
      '',
      'WASD / arrows wade · click a charted corridor to ink a route',
      'Space fires an ink-burst flare · silt slows you · wrong turns',
      'cost tide time. Five depths. Par is on the HUD.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, p.x + p.w / 2, p.y + 132 + i * 23));
    ctx.fillStyle = Math.sin(world.time * 4) > -0.3 ? '#7ee8f7' : '#3d7d99';
    ctx.font = '800 21px Georgia, serif';
    ctx.fillText('Press ENTER to wade in', p.x + p.w / 2, p.y + p.h - 26);
    return;
  }
  if (world.phase === 'paused') {
    const p = panel(ctx, 420, 170);
    ctx.fillStyle = '#ffd34d';
    ctx.font = '800 38px Georgia, serif';
    ctx.fillText('HELD BREATH', p.x + p.w / 2, p.y + 68);
    ctx.fillStyle = '#d7e6ef';
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText('The tide waits for no one — except now.', p.x + p.w / 2, p.y + 100);
    ctx.fillText('P or Esc to resume · R to retry the depth', p.x + p.w / 2, p.y + 130);
    return;
  }
  if (world.phase === 'drowned') {
    ctx.fillStyle = 'rgba(8,40,70,0.45)';
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
    const p = panel(ctx, 560, 250);
    ctx.fillStyle = '#ff8fab';
    ctx.font = '800 40px Georgia, serif';
    ctx.fillText('THE TIDE TOOK THE CHART', p.x + p.w / 2, p.y + 72);
    ctx.fillStyle = '#eef4f8';
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText(`Depth ${world.depth} drowned at ${world.moves} moves with the chart ${chartPercent(world)}% inked.`, p.x + p.w / 2, p.y + 112);
    ctx.fillText('The Astrolabe Door is still down there. It can wait one more tide.', p.x + p.w / 2, p.y + 140);
    ctx.fillStyle = '#7ee8f7';
    ctx.font = '800 20px Georgia, serif';
    ctx.fillText('Press R to retry this depth', p.x + p.w / 2, p.y + 196);
    return;
  }
  if (world.phase === 'depth-complete' || world.phase === 'atlas') {
    const r = world.lastDepthResult;
    const atlas = world.phase === 'atlas';
    const p = panel(ctx, 600, atlas ? 330 : 300);
    ctx.fillStyle = '#ffd34d';
    ctx.font = '800 42px Georgia, serif';
    ctx.fillText(atlas ? '★ ATLAS COMPLETE ★' : `DEPTH ${r.depth} CHARTED`, p.x + p.w / 2, p.y + 62);
    ctx.fillStyle = '#9fc6d8';
    ctx.font = 'italic 600 17px Georgia, serif';
    ctx.fillText(atlas ? 'Every flooded corridor inked. The Drowned Atlas is yours.' : world.level.cfg.name, p.x + p.w / 2, p.y + 92);
    ctx.fillStyle = '#eef4f8';
    ctx.font = '700 19px Georgia, serif';
    const rows = atlas
      ? [
          `Total time  ${formatClock(world.totalTime)}      Total moves  ${world.totalMoves}`,
          `Chart fragments  ${world.totalFragments} / 30      Final score  ${world.score}`,
          `Depth 5: ${formatClock(r.time)} · ${r.moves} moves · par ${formatClock(r.parTime)} · ${r.parMoves} mv`,
        ]
      : [
          `Time  ${formatClock(r.time)}   ·   Moves  ${r.moves}   ·   Fragments  ${r.fragments} / ${r.fragmentsTotal}`,
          `Par  ${formatClock(r.parTime)} · ${r.parMoves} moves — ${r.beatPar ? 'PAR BEATEN ★' : 'par stands, for now'}`,
          `Depth score  +${r.gained}      Running score  ${world.score}`,
        ];
    rows.forEach((row, i) => ctx.fillText(row, p.x + p.w / 2, p.y + 138 + i * 32));
    // Depth pips.
    for (let i = 1; i <= 5; i++) {
      const px = p.x + p.w / 2 + (i - 3) * 44, py = p.y + 138 + rows.length * 32 + 6;
      ctx.fillStyle = i <= world.depth ? '#ffd34d' : 'rgba(255,211,77,0.25)';
      ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#20303c';
      ctx.font = '800 13px Georgia, serif';
      ctx.fillText(String(i), px, py + 4.5);
    }
    ctx.fillStyle = '#7ee8f7';
    ctx.font = '800 20px Georgia, serif';
    ctx.fillText(atlas ? 'Press ENTER to chart the atlas again' : `Press ENTER for Depth ${world.depth + 1}`, p.x + p.w / 2, p.y + p.h - 28);
  }
}
