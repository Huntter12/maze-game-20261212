// The crown-hunter: crimson cape, coral coat, teal wide-brim hat with tiny
// crown spikes, satchel and quill. Drawn big and bright in every frame so
// the eye finds the hero instantly, with a running bob and squash-stretch.

export function drawCartographer(ctx, x, y, scale, facing, walkPhase, time) {
  const bob = Math.sin(walkPhase * 2) * 1.6 * scale;
  const squash = 1 + Math.sin(walkPhase * 2) * 0.05;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(facing * scale, scale * squash);

  // Wake rings in the water around the boots.
  ctx.strokeStyle = 'rgba(120,220,235,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 2; i++) {
    const r = 13 + ((time * 14 + i * 9) % 18);
    ctx.globalAlpha = 0.5 - (r - 13) / 45;
    ctx.beginPath();
    ctx.ellipse(0, 16, r, r * 0.36, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Shadow.
  ctx.fillStyle = 'rgba(4,16,30,0.4)';
  ctx.beginPath(); ctx.ellipse(0, 17, 13, 4.5, 0, 0, Math.PI * 2); ctx.fill();

  // Legs mid-wade.
  const legSwing = Math.sin(walkPhase * 2) * 5;
  ctx.strokeStyle = '#274b63';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3, 6); ctx.lineTo(-3 + legSwing, 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, 6); ctx.lineTo(4 - legSwing, 16); ctx.stroke();
  // Boots.
  ctx.fillStyle = '#3a2a18';
  ctx.fillRect(-7 + legSwing, 15, 8, 4);
  ctx.fillRect(1 - legSwing, 15, 8, 4);

  // Flowing crimson cape behind the coat, rippling as she runs.
  const capeWave = Math.sin(time * 6 + walkPhase) * 3;
  ctx.fillStyle = '#c9184a';
  ctx.beginPath();
  ctx.moveTo(-4, -10);
  ctx.quadraticCurveTo(-20 - capeWave, -2, -17 - capeWave, 13);
  ctx.quadraticCurveTo(-9, 9, -5, 11);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,211,77,0.9)';
  ctx.beginPath(); ctx.arc(-13 - capeWave * 0.6, 4, 2.2, 0, Math.PI * 2); ctx.fill();

  // Coral coat with a gold-trimmed hem.
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath();
  ctx.moveTo(-9, 10); ctx.lineTo(-7, -8); ctx.quadraticCurveTo(0, -12, 7, -8);
  ctx.lineTo(10, 10); ctx.quadraticCurveTo(0, 14, -9, 10);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-9, 9); ctx.quadraticCurveTo(0, 13, 10, 9); ctx.stroke();
  // Coat buttons + belt.
  ctx.fillStyle = '#7a2d1e';
  ctx.fillRect(-8, 1, 17, 3);
  ctx.fillStyle = '#ffd34d';
  ctx.fillRect(-2, 0.5, 5, 4);
  ctx.beginPath(); ctx.arc(1, -5, 1.6, 0, Math.PI * 2); ctx.fill();

  // Satchel with a rolled chart poking out.
  ctx.fillStyle = '#8a5a2b';
  roundRectPath(ctx, -15, -2, 9, 10, 2); ctx.fill();
  ctx.strokeStyle = '#5d3c1a'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#f3e3b3';
  ctx.save();
  ctx.translate(-12, -4); ctx.rotate(-0.5);
  ctx.fillRect(-2, -8, 4.5, 9);
  ctx.fillStyle = '#c9a24d'; ctx.fillRect(-2, -8, 4.5, 2);
  ctx.restore();

  // Arm holding the quill up, ready to ink the next corridor.
  ctx.strokeStyle = '#e04a36';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(13, -11 + Math.sin(time * 3) * 1.2); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(13.5, -11.5 + Math.sin(time * 3) * 1.2, 3, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(14, -12 + Math.sin(time * 3) * 1.2);
  ctx.rotate(0.7);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.quadraticCurveTo(7, -9, 3, -15); ctx.quadraticCurveTo(-2, -8, 0, 0);
  ctx.fill();
  ctx.strokeStyle = '#35d3e8'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(3, -14); ctx.stroke();
  ctx.restore();

  // Head, scarf and the wide teal hat.
  ctx.fillStyle = '#35d3e8';
  ctx.fillRect(-5, -13, 11, 4);
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(1, -17, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#20303c';
  ctx.beginPath(); ctx.arc(4.5, -17.5, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b06a3b'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(4, -14.5, 2.6, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#146b7a';
  ctx.beginPath(); ctx.ellipse(0, -22, 13, 3.6, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-7, -22); ctx.quadraticCurveTo(-6, -31, 1, -31.5);
  ctx.quadraticCurveTo(8, -31, 7, -22); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd34d';
  ctx.fillRect(-7, -24.5, 14, 2.6);
  // Tiny crown spikes on the hat band: she came for the Sunken Crown.
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5 - 2, -24.5); ctx.lineTo(i * 5, -29.5); ctx.lineTo(i * 5 + 2, -24.5);
    ctx.closePath(); ctx.fill();
  }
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
