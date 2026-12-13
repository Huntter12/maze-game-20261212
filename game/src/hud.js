// FLOODRING side panel: the flood budget in huge numerals, hearts / keys
// / gems / score / steps, and the chart — a miniature ring map that
// fills sector by sector as the diver explores. Plus phase overlays.

import { cellId } from './polar-maze.js';
import { DISC, PANEL, VIEW, floodRadius } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawChart(ctx, world, cx, cy, rOut) {
  const { maze } = world.level;
  const rIn = rOut * (DISC.rIn / DISC.rOut);
  const th = (rOut - rIn) / maze.rings;
  ctx.beginPath();
  ctx.arc(cx, cy, rOut + 7, 0, Math.PI * 2);
  ctx.fillStyle = '#0e4d7a';
  ctx.fill();
  for (let r = 0; r < maze.rings; r++) {
    for (let s = 0; s < maze.sectors; s++) {
      const a0 = (s / maze.sectors) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((s + 1) / maze.sectors) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx, cy, rIn + (r + 1) * th, a0, a1);
      ctx.arc(cx, cy, rIn + r * th, a1, a0, true);
      ctx.closePath();
      ctx.fillStyle = world.explored.has(cellId(maze, r, s)) ? '#ffe9a3' : 'rgba(247,227,176,0.32)';
      ctx.fill();
    }
  }
  // Flood front on the chart too.
  const fr = rOut * (floodRadius(world) / DISC.rOut);
  if (fr < rOut) {
    ctx.beginPath();
    ctx.arc(cx, cy, rOut, 0, Math.PI * 2);
    ctx.arc(cx, cy, Math.max(0, fr), 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(0,119,204,0.6)';
    ctx.fill();
  }
  // Gate + keys + diver dots.
  ctx.beginPath();
  ctx.arc(cx, cy, rIn - 2, 0, Math.PI * 2);
  ctx.fillStyle = world.gateOpen ? '#ffd23e' : '#8a6d2f';
  ctx.fill();
  const dot = (r, s, color, rad) => {
    const rr = rIn + (r + 0.5) * th;
    const a = ((s + 0.5) / maze.sectors) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, rad, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  };
  for (const key of world.level.keys) if (!key.taken) dot(key.r, key.s, '#ffb300', 5);
  for (const eel of world.eels) dot(eel.r, eel.s, '#27c46b', 4.4);
  dot(world.hero.r, world.hero.s, '#e63b2e', 6);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  const hr = rIn + (world.hero.r + 0.5) * th;
  const ha = ((world.hero.s + 0.5) / maze.sectors) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(ha) * hr, cy + Math.sin(ha) * hr, 6, 0, Math.PI * 2);
  ctx.stroke();
}

function statBox(ctx, x, y, w, label, value, color) {
  roundRect(ctx, x, y, w, 62, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(23,58,94,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#5a7186';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 19);
  ctx.fillStyle = color;
  ctx.font = '900 29px system-ui, sans-serif';
  ctx.fillText(value, x + w / 2, y + 50);
}

export function drawHud(ctx, world) {
  const { x, y, w, h } = PANEL;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = 'rgba(255,248,230,0.94)';
  ctx.fill();
  ctx.strokeStyle = '#173a5e';
  ctx.lineWidth = 3.4;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0e4d7a';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText('FLOODRING', x + 24, y + 52);
  ctx.fillStyle = '#e63b2e';
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.fillText('ESCAPE THE RISING RING', x + 26, y + 76);

  // Level pips.
  for (let i = 1; i <= 5; i++) {
    const px = x + w - 196 + i * 34;
    ctx.beginPath();
    ctx.arc(px, y + 42, 14, 0, Math.PI * 2);
    ctx.fillStyle = i === world.depth ? '#e63b2e' : i < world.depth || i <= world.unlocked ? '#ffb300' : '#c9d4de';
    ctx.fill();
    ctx.strokeStyle = '#173a5e';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i), px, y + 47.5);
  }
  ctx.fillStyle = '#5a7186';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`RING ${world.depth} OF 5`, x + w - 24, y + 76);

  // THE FLOOD BUDGET: giant seconds + draining bar.
  const secs = Math.max(0, Math.ceil(world.timeLeft));
  const frac = Math.max(0, world.timeLeft) / world.timeTotal;
  const danger = frac < 0.25;
  ctx.textAlign = 'left';
  ctx.fillStyle = danger ? '#ff3b30' : '#0077cc';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillText('🌊 FLOOD REACHES THE GATE IN', x + 24, y + 112);
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText(`${secs}s`, x + 22, y + 172);
  const barX = x + 196, barW = w - 220;
  roundRect(ctx, barX, y + 122, barW, 34, 17);
  ctx.fillStyle = '#d7e6f2';
  ctx.fill();
  if (frac > 0) {
    roundRect(ctx, barX, y + 122, Math.max(34, barW * frac), 34, 17);
    ctx.fillStyle = danger ? '#ff3b30' : '#00a8e8';
    ctx.fill();
  }
  ctx.strokeStyle = '#173a5e';
  ctx.lineWidth = 2.6;
  roundRect(ctx, barX, y + 122, barW, 34, 17);
  ctx.stroke();
  ctx.fillStyle = '#173a5e';
  ctx.font = '800 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('dry rings left shrink as the water closes in', barX + barW / 2, y + 178);

  // Stat boxes.
  const bw = (w - 48 - 24) / 4;
  const hearts = '❤'.repeat(world.hearts) + '🤍'.repeat(Math.max(0, 3 - world.hearts));
  statBox(ctx, x + 24, y + 192, bw, 'HEARTS', hearts, '#e63b2e');
  statBox(ctx, x + 32 + bw, y + 192, bw, 'KEYS', `🔑 ${world.keysHeld}/${world.level.keys.length}`, '#b97a00');
  statBox(ctx, x + 40 + bw * 2, y + 192, bw, 'GEMS', `💎 ${world.gemsGot}`, '#0e7ea8');
  statBox(ctx, x + 48 + bw * 3, y + 192, bw, 'SCORE', String(world.score), '#173a5e');

  // Steps / combo / stamina row.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#173a5e';
  ctx.font = '900 19px system-ui, sans-serif';
  ctx.fillText(`👣 ${world.moves} steps`, x + 24, y + 286);
  if (world.combo > 1) {
    ctx.fillStyle = '#ff7a1a';
    ctx.fillText(`🔥 COMBO x${world.combo}`, x + 196, y + 286);
  }
  ctx.fillStyle = '#5a7186';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('SPRINT', x + 392, y + 286);
  roundRect(ctx, x + 452, y + 272, 150, 15, 7);
  ctx.fillStyle = '#d7e6f2';
  ctx.fill();
  roundRect(ctx, x + 452, y + 272, Math.max(12, 150 * world.stamina), 15, 7);
  ctx.fillStyle = '#27c46b';
  ctx.fill();

  // Chart that fills + legend.
  ctx.fillStyle = '#173a5e';
  ctx.font = '900 16px system-ui, sans-serif';
  ctx.fillText('CHART — fills as you swim', x + 24, y + 322);
  const exploredPct = Math.round((world.explored.size / (world.level.maze.rings * world.level.maze.sectors)) * 100);
  ctx.fillStyle = '#0e7ea8';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.fillText(`${exploredPct}% charted`, x + 24, y + 352);
  ctx.fillStyle = '#41586c';
  ctx.font = '700 15.5px system-ui, sans-serif';
  const lines = [
    '🔑 keys open the golden EXIT gate',
    '🐍 eels hunt you — a bite costs a heart',
    '💎 outer gems flood first: grab or lose',
    'F sonar pings the route · click = swim there',
    'Arrows / WASD swim · Shift sprint · P pause',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 24, y + 372 + i * 18));
  drawChart(ctx, world, x + w - 104, y + 352, 70);

  // Message banner.
  if (world.messageT > 0 && world.message) {
    ctx.font = '900 20px system-ui, sans-serif';
    const tw = ctx.measureText(world.message).width + 36;
    roundRect(ctx, DISC.cx - tw / 2, VIEW.h - 52, tw, 38, 19);
    ctx.fillStyle = 'rgba(23,58,94,0.92)';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, DISC.cx, VIEW.h - 26);
  }
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(10,38,66,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 620, h = 64 + lines.length * 34 + 30;
  const x = (VIEW.w - w) / 2, y = (VIEW.h - h) / 2;
  roundRect(ctx, x, y, w, h, 24);
  ctx.fillStyle = '#fff8e6';
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(title, VIEW.w / 2, y + 58);
  ctx.fillStyle = '#274b6b';
  ctx.font = '700 21px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, y + 102 + i * 34));
}

export function drawPanels(ctx, world) {
  if (world.phase === 'title') {
    overlay(ctx, '🌊 FLOODRING', [
      'A ring labyrinth. A rising flood. One golden gate.',
      'Swim inward, grab the keys, dodge the eels,',
      'and reach the EXIT before the water takes the ring.',
      'Arrows / WASD or click to swim · F sonar · Shift sprint',
      '▶  Press ENTER to dive',
    ], '#0e4d7a');
  } else if (world.phase === 'level-complete') {
    overlay(ctx, `RING ${world.depth} CLEAR! ${'★'.repeat(world.stars)}${'☆'.repeat(3 - world.stars)}`, [
      `Score ${world.score} · ${world.moves} steps · ${world.gemsGot} gems · ${Math.ceil(world.timeLeft)}s to spare`,
      'The next ring is deeper, and the flood faster.',
      '▶  Press ENTER for the next ring',
    ], '#1d9e57');
  } else if (world.phase === 'champion') {
    overlay(ctx, `🏆 FLOODRING CHAMPION ${'★'.repeat(world.stars)}`, [
      `Final score ${world.score} · ${world.totalMoves} steps · ${world.totalGems} gems`,
      'You outswam the flood through all five rings.',
      '▶  Press ENTER to play again',
    ], '#b97a00');
  } else if (world.phase === 'failed') {
    overlay(ctx, '🌊 THE FLOOD WINS', [
      world.failReason || 'The water took the ring.',
      `Score ${world.score} · ${world.moves} steps · ${world.gemsGot} gems`,
      '▶  Press R to dive again',
    ], '#e63b2e');
  } else if (world.phase === 'paused') {
    overlay(ctx, '⏸ PAUSED', ['Press P to keep swimming.'], '#173a5e');
  }
}
