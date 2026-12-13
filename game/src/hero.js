// The Tiltworks robot: a teal one-eyed runner on a single fat wheel, with a
// coral scarf streaming behind and a battery pack on its back. Drawn LARGE
// in every frame — the eye must find the hero at thumbnail size — with a
// rolling bob, squash-stretch and a blinking antenna light.

export function drawRobot(ctx, x, y, scale, facing, walkPhase, time) {
  const bob = Math.abs(Math.sin(walkPhase * 2)) * 2.2 * scale;
  const squash = 1 + Math.sin(walkPhase * 2) * 0.045;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(facing * scale, scale * squash);

  // Ground shadow on the factory floor.
  ctx.fillStyle = 'rgba(46,32,18,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 20 + bob / scale, 17, 5.5, 0, 0, Math.PI * 2); ctx.fill();

  // Coral scarf streaming behind, rippling as it runs.
  const wave = Math.sin(time * 7 + walkPhase) * 3.2;
  ctx.fillStyle = '#ff5a47';
  ctx.beginPath();
  ctx.moveTo(-6, -22);
  ctx.quadraticCurveTo(-26 - wave, -18, -30 - wave, -6);
  ctx.quadraticCurveTo(-20 - wave * 0.5, -10, -8, -14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(-27 - wave, -8, 2.6, 0, Math.PI * 2); ctx.fill();

  // The one fat wheel, hub spokes spinning with the run.
  ctx.fillStyle = '#26303c';
  ctx.beginPath(); ctx.arc(0, 11, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3d4c5e';
  ctx.beginPath(); ctx.arc(0, 11, 7.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = walkPhase * 2.2 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.lineTo(Math.cos(a) * 7, 11 + Math.sin(a) * 7);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath(); ctx.arc(0, 11, 2.6, 0, Math.PI * 2); ctx.fill();

  // Battery pack on the back, charge bars glowing.
  ctx.fillStyle = '#146b7a';
  roundRectPath(ctx, -17, -20, 9, 18, 3); ctx.fill();
  ctx.strokeStyle = '#0b4550'; ctx.lineWidth = 1.6; ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < 2 || Math.sin(time * 5) > 0 ? '#57e389' : '#2c7a4b';
    ctx.fillRect(-15, -17 + i * 5.4, 5, 3.4);
  }

  // Teal barrel body with a cream belly plate and rivets.
  const bodyGrad = ctx.createLinearGradient(-13, -30, 13, 4);
  bodyGrad.addColorStop(0, '#2ec4b6');
  bodyGrad.addColorStop(1, '#128a7d');
  ctx.fillStyle = bodyGrad;
  roundRectPath(ctx, -13, -30, 26, 34, 10); ctx.fill();
  ctx.strokeStyle = '#0b5a50'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fdf3d8';
  roundRectPath(ctx, -8, -8, 16, 11, 5); ctx.fill();
  ctx.fillStyle = '#ff5a47';
  ctx.beginPath();
  ctx.moveTo(0, -6.4); ctx.lineTo(3.4, -2.6); ctx.lineTo(0, 1.2); ctx.lineTo(-3.4, -2.6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(-10, -26, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(10, -26, 1.7, 0, Math.PI * 2); ctx.fill();

  // Arms: one pumping back, one raised holding the route stylus.
  const swing = Math.sin(walkPhase * 2) * 4;
  ctx.strokeStyle = '#128a7d'; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-11, -16); ctx.lineTo(-18, -6 + swing); ctx.stroke();
  ctx.fillStyle = '#26303c';
  ctx.beginPath(); ctx.arc(-18.5, -5 + swing, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#128a7d';
  ctx.beginPath(); ctx.moveTo(11, -17); ctx.lineTo(19, -26 + Math.sin(time * 3) * 1.4); ctx.stroke();
  ctx.fillStyle = '#26303c';
  ctx.beginPath(); ctx.arc(19.5, -27 + Math.sin(time * 3) * 1.4, 3.4, 0, Math.PI * 2); ctx.fill();
  // The stylus, tip glowing: it draws the dashed route.
  ctx.save();
  ctx.translate(20, -28 + Math.sin(time * 3) * 1.4);
  ctx.rotate(0.6);
  ctx.fillStyle = '#ffd34d';
  ctx.fillRect(-1.6, -13, 3.2, 13);
  ctx.fillStyle = '#ff5a47';
  ctx.shadowColor = '#ff5a47'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(0, -14.5, 2.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // The one big eye: white, iris, hard glint.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(2, -21, 8.6, 7.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0b5a50'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#26303c';
  ctx.beginPath(); ctx.arc(4.6, -21, 4.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#35d3e8';
  ctx.beginPath(); ctx.arc(4.6, -21, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(6.2, -23, 1.5, 0, Math.PI * 2); ctx.fill();
  // Determined brow plate.
  ctx.fillStyle = '#ff5a47';
  roundRectPath(ctx, -6, -31.5, 17, 4.6, 2.3); ctx.fill();

  // Antenna with blinking beacon.
  ctx.strokeStyle = '#26303c'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-2, -30); ctx.quadraticCurveTo(-4, -39, -1, -44); ctx.stroke();
  const blink = Math.sin(time * 6) > 0.25;
  ctx.fillStyle = blink ? '#ffd34d' : '#c9a24d';
  ctx.shadowColor = '#ffd34d'; ctx.shadowBlur = blink ? 11 : 0;
  ctx.beginPath(); ctx.arc(-1, -45.5, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
