// Solid 8-bit pixel plane in side view, flying left to right.
// Tuxedo cat pilot in front, shark co-pilot behind, crisp against the ASCII city.
export function drawPixelPlane(ctx, cx, cy, scale, pitch, fever, time) {
  const u = scale;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pitch * 0.28);
  if (fever) {
    ctx.fillStyle = 'rgba(255,95,158,0.16)';
    ctx.beginPath(); ctx.ellipse(-u * 2, 0, u * 14, u * 5.5, 0, 0, Math.PI * 2); ctx.fill();
  }
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x * u, y * u, w * u + 0.6, h * u + 0.6); };
  // Exhaust puffs and fever trail behind the tail.
  for (let i = 0; i < 5; i++) {
    const drift = ((time * 3 + i * 0.37) % 1);
    ctx.globalAlpha = 0.5 - drift * 0.4;
    px(-13.5 - drift * 5, -0.4 + Math.sin(time * 9 + i) * 0.5, 1.1, 1.1, fever ? '#ff8fb5' : '#f0e6d2');
  }
  ctx.globalAlpha = 1;
  // Tail fin and tailplane.
  px(-12.4, -3.6, 1.4, 3.4, '#ff5f9e');
  px(-12.4, -3.6, 3.2, 1.1, '#ff8fb5');
  px(-12.8, 0.6, 3.6, 1.1, '#c9974f');
  // Fuselage, stepped nose to the right.
  px(-11.5, -1.7, 17, 3.2, '#d9a85c');
  px(-10.5, -2.4, 13, 1.0, '#e8bd76');
  px(5.5, -1.2, 3.4, 2.2, '#e8bd76');
  px(8.9, -0.7, 1.8, 1.3, '#ffb84d');
  px(-11.5, 1.1, 15, 0.9, '#a8742f');
  // Main wing sweeping down, mail sack mark on the body.
  for (let i = 0; i < 5; i++) px(-1.5 - i * 0.85, 1.2 + i * 0.72, 3.4 - i * 0.28, 1.0, i > 2 ? '#ffb84d' : '#c9974f');
  px(-7.6, -1.1, 2.5, 2.2, '#ff5f9e');
  ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.round(u * 1.7)}px monospace`; ctx.textAlign = 'center';
  ctx.fillText('@', -6.35 * u, 0.75 * u);
  // Cockpit rim.
  px(-4.6, -2.9, 9.4, 0.8, '#8a5a24');
  // Shark co-pilot behind: blue head, dorsal fin, teeth grin.
  px(-3.6, -7.6, 1.1, 1.9, '#5b84a8');
  px(-4.9, -6.1, 4.3, 3.3, '#5b84a8');
  px(-1.6, -5.1, 0.75, 0.75, '#10202e');
  px(-2.3, -3.95, 2.2, 0.95, '#ffffff');
  px(-1.75, -3.95, 0.4, 0.95, '#5b84a8'); px(-0.85, -3.95, 0.4, 0.95, '#5b84a8');
  // Tuxedo cat pilot in front: ears, black head, white stripe, amber eye, pink nose.
  px(1.0, -7.8, 1.1, 1.7, '#1c1512'); px(3.9, -7.8, 1.1, 1.7, '#1c1512');
  px(0.8, -6.4, 4.5, 3.5, '#1c1512');
  px(2.7, -6.4, 0.85, 1.9, '#f5eedd');
  px(4.15, -5.15, 0.8, 0.8, '#ffb84d');
  px(3.6, -4.15, 1.9, 1.0, '#f5eedd'); px(5.05, -4.35, 0.62, 0.5, '#ff8fb5');
  // Propeller blur at the nose.
  ctx.fillStyle = 'rgba(240,230,210,0.55)';
  const blur = Math.sin(time * 42) * u * 0.7;
  ctx.fillRect(10.9 * u, -4.6 * u + blur * 0.2, u * 0.55, u * 9.2);
  px(10.55, -0.55, 0.9, 1.1, '#8a5a24');
  ctx.restore();
}

// Matrix form in side view: pixels dissolve into a glowing character craft.
export function drawCharacterCraft(ctx, cx, cy, scale, pitch, time) {
  const lines = [
    '     /\\   /\\       ',
    '    (@@) <><>      ',
    ' <==(@@@@)=======>*',
    '     \\/   \\/       ',
  ];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pitch * 0.22);
  ctx.font = `bold ${Math.round(scale * 2.6)}px monospace`;
  ctx.textAlign = 'center';
  ctx.shadowColor = '#39ff6a';
  ctx.shadowBlur = 18 + Math.sin(time * 6) * 6;
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 2 ? '#d8ffd8' : '#52ff7a';
    ctx.fillText(line, 0, (i - 1.4) * scale * 2.35);
  });
  ctx.restore();
}
