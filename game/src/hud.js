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
  ctx.fillText('EMBERCROWN', 14, 26);
  ctx.fillStyle = '#9fc6d8';
  ctx.font = '600 12px Georgia, serif';
  ctx.fillText('Labyrinth of the Sunken Crown', 14, 45);

  // Fixed columns: labels and values can never collide, whatever the numbers.
  hudStat(ctx, 246, 'LEVEL', `${world.depth} / 5`);
  const low = world.tideLeft <= 20 && world.phase === 'play';
  const tideColour = low ? (Math.sin(world.time * 7) > 0 ? '#ff3d71' : '#ff8fab') : '#7ee8f7';
  hudStat(ctx, 324, 'TIME LEFT', formatClock(world.tideLeft), tideColour, 27);
  hudStat(ctx, 440, 'MOVES', String(world.moves));
  let x = 516;
  // Keys as little brass glyphs.
  ctx.fillStyle = '#8fb4c7';
  ctx.font = '700 10.5px Georgia, serif';
  ctx.fillText('KEYS', x, 19);
  for (let i = 0; i < Math.max(1, world.keysHeld); i++) {
    const kx = x + 9 + i * 30, ky = 36;
    ctx.strokeStyle = world.keysHeld > i ? '#ffd34d' : 'rgba(255,211,77,0.3)';
    ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(kx - 5, ky, 5.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + 13, ky); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(kx + 9, ky); ctx.lineTo(kx + 9, ky + 6); ctx.moveTo(kx + 13, ky); ctx.lineTo(kx + 13, ky + 7); ctx.stroke();
  }
  x = 612;
  hudStat(ctx, x, 'RELICS', `${world.fragmentsGot} / ${world.level.fragments.length}`, '#35d3e8');
  x = 718;
  hudStat(ctx, x, 'MAP FOUND', `${chartPercent(world)}%`, '#f3d98b');
  x = 828;
  // Flares as ink drops.
  ctx.fillStyle = '#8fb4c7';
  ctx.font = '700 10.5px Georgia, serif';
  ctx.fillText('FLARES', x, 19);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < world.flares ? '#35d3e8' : 'rgba(53,211,232,0.22)';
    ctx.beginPath();
    ctx.arc(x + 8 + i * 20, 37, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  hudStat(ctx, 922, `PAR ${formatClock(world.level.parTime)} · ${world.level.parMoves}mv`, `◆ ${world.gemsGot}/${world.level.gems.length}`, '#ff8fab', 24);
  hudStat(ctx, 1086, 'SCORE', String(world.score), '#ffd34d');
  // Hearts, gems and the sprint stamina bar: stakes at a glance.
  ctx.font = '800 20px Georgia, serif'; ctx.textAlign = 'left';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < world.hearts ? '#ff3d71' : 'rgba(255,61,113,0.25)';
    ctx.fillText('♥', 1006 + i * 22, 45);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(1086, 48, 120, 6);
  ctx.fillStyle = world.stamina > 0.25 ? '#57c785' : '#ff8fab';
  ctx.fillRect(1086, 48, 120 * Math.max(0, Math.min(1, world.stamina)), 6);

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

  if (world.phase === 'play' && world.danger <= 5 && !world.banner) {
    ctx.fillStyle = Math.sin(world.time * 8) > 0 ? 'rgba(160,10,40,0.92)' : 'rgba(120,5,30,0.92)';
    roundRect(ctx, PLAY.x + PLAY.w / 2 - 190, PLAY.y + PLAY.h - 44, 380, 32, 9); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '800 17px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(`⚠ SENTINEL ${world.danger} TILES AWAY — RUN!`, PLAY.x + PLAY.w / 2, PLAY.y + PLAY.h - 22);
  }
  // Big centre banner (gate open, time surge).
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
    ctx.fillText('EMBERCROWN', p.x + p.w / 2, p.y + 66);
    ctx.fillStyle = '#9fc6d8';
    ctx.font = 'italic 600 19px Georgia, serif';
    ctx.fillText('— Labyrinth of the Sunken Crown —', p.x + p.w / 2, p.y + 96);
    ctx.fillStyle = '#eef4f8';
    ctx.font = '600 16.5px Georgia, serif';
    const lines = [
      'Race the jungle labyrinth for the Sunken Crown: grab golden',
      'keys, unlock the barred gates, hoard gems and sun relics,',
      'and reach the glowing Crown Gate before time runs out —',
      'while stone sentinels hunt you through the corridors.',
      '',
      'WASD / arrows run · SHIFT sprints (stamina) · click = route',
      'Space fires a lantern flare · mud slows you · a sentinel',
      'touch costs a heart. Five levels, three stars each.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, p.x + p.w / 2, p.y + 132 + i * 23));
    ctx.fillStyle = Math.sin(world.time * 4) > -0.3 ? '#7ee8f7' : '#3d7d99';
    ctx.font = '800 21px Georgia, serif';
    ctx.fillText('Press ENTER to run the labyrinth', p.x + p.w / 2, p.y + p.h - 26);
    return;
  }
  if (world.phase === 'paused') {
    const p = panel(ctx, 420, 170);
    ctx.fillStyle = '#ffd34d';
    ctx.font = '800 38px Georgia, serif';
    ctx.fillText('PAUSED', p.x + p.w / 2, p.y + 68);
    ctx.fillStyle = '#d7e6ef';
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText('The sentinels wait. For now.', p.x + p.w / 2, p.y + 100);
    ctx.fillText('P or Esc to resume · R to retry the level', p.x + p.w / 2, p.y + 130);
    return;
  }
  if (world.phase === 'drowned') {
    ctx.fillStyle = 'rgba(8,40,70,0.45)';
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.w, PLAY.h);
    const p = panel(ctx, 560, 250);
    ctx.fillStyle = '#ff8fab';
    ctx.font = '800 40px Georgia, serif';
    ctx.fillText(world.hearts <= 0 ? 'THE SENTINELS GOT YOU' : 'TIME RAN OUT', p.x + p.w / 2, p.y + 72);
    ctx.fillStyle = '#eef4f8';
    ctx.font = '600 17px Georgia, serif';
    ctx.fillText(`Level ${world.depth} ended at ${world.moves} moves, map ${chartPercent(world)}% found, ${world.gemsGot} gems.`, p.x + p.w / 2, p.y + 112);
    ctx.fillText('The Sunken Crown is still in there. One more run.', p.x + p.w / 2, p.y + 140);
    ctx.fillStyle = '#7ee8f7';
    ctx.font = '800 20px Georgia, serif';
    ctx.fillText('Press R to retry this level', p.x + p.w / 2, p.y + 196);
    return;
  }
  if (world.phase === 'depth-complete' || world.phase === 'atlas') {
    const r = world.lastDepthResult;
    const atlas = world.phase === 'atlas';
    const p = panel(ctx, 600, atlas ? 330 : 300);
    ctx.fillStyle = '#ffd34d';
    ctx.font = '800 42px Georgia, serif';
    ctx.fillText(atlas ? '♛ CROWN CLAIMED ♛' : `LEVEL ${r.depth} CLEARED!`, p.x + p.w / 2, p.y + 62);
    ctx.fillStyle = '#9fc6d8';
    ctx.font = 'italic 600 17px Georgia, serif';
    ctx.fillText(atlas ? 'Every guardian outrun. The Sunken Crown is yours.' : world.level.cfg.name, p.x + p.w / 2, p.y + 92);
    ctx.fillStyle = '#eef4f8';
    ctx.font = '700 19px Georgia, serif';
    const rows = atlas
      ? [
          `Total time  ${formatClock(world.totalTime)}      Total moves  ${world.totalMoves}`,
          `Sun relics  ${world.totalFragments} / 30      Final score  ${world.score}`,
          `Level 5: ${formatClock(r.time)} · ${r.moves} moves · gems ${r.gems}/${r.gemsTotal} · ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}`,
        ]
      : [
          `Time  ${formatClock(r.time)}   ·   Moves  ${r.moves}   ·   Gems  ${r.gems} / ${r.gemsTotal}   ·   ♥ ${r.hearts}`,
          `Par  ${formatClock(r.parTime)} · ${r.parMoves} moves — ${r.beatPar ? 'PAR BEATEN ★' : 'par stands, for now'}   ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}`,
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
    ctx.fillText(atlas ? 'Press ENTER to run the labyrinth again' : `Press ENTER for Level ${world.depth + 1}`, p.x + p.w / 2, p.y + p.h - 28);
  }
}
