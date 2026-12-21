// Side-scrolling ASCII Kowloon City and Matrix rendering.
// True character texture: individual glyphs with dark gaps, gently bobbing,
// parallax tower layers scrolling right to left behind the flight line.
import { W, H, PALETTE, clamp, hash } from './config.js';

const GLYPHS = '#[]|/\\=+*:.';
const SIGNS = ['九龍城', '茶餐廳', '藥房', '金行', '冰室', '麻雀', '當舖', '涼茶'];
const RAIN = 'アイウエオカキクケコサシスセソ0123456789';
export const PLANE_X = 300;
export const PX_PER_M = 4.2;

export function screenY(y) { return H * 0.485 + y * 185; }
export function screenPos(state, obj, nowDist) {
  const x = PLANE_X + (obj.dist - nowDist) * PX_PER_M;
  if (x < -140 || x > W + 160) return null;
  return { x, y: screenY(obj.y) };
}

function glyph(ctx, ch, x, y, size, colour, alpha, bobPhase, time, bobAmp) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.font = `${size}px monospace`;
  ctx.fillText(ch, x, y + Math.sin(time * 1.6 + bobPhase) * bobAmp);
  ctx.globalAlpha = 1;
}

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241407'); g.addColorStop(0.55, '#1a0f06'); g.addColorStop(1, '#0f0803');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Bronze moon of characters, slow parallax.
  const moonX = 1050 - (state.dist * 0.35 % 1400);
  for (let i = 0; i < 46; i++) {
    const a = hash(i) * Math.PI * 2, r = hash(i + 90) * 42;
    glyph(ctx, i % 3 ? 'o' : '*', moonX + Math.cos(a) * r, 112 + Math.sin(a) * r * 0.8, 15, PALETTE.amber, 0.5, i, state.time, 2);
  }
  // Drifting cloud and star glyphs.
  for (let i = 0; i < 320; i++) {
    const x = ((hash(i * 3) * 1600 - state.dist * (2 + hash(i) * 3)) % 1400 + 1400) % 1400 - 60;
    const y = 40 + hash(i * 7) * H * 0.42;
    glyph(ctx, GLYPHS[i % GLYPHS.length], x, y, 11 + hash(i) * 9, PALETTE.dim, 0.16 + hash(i * 11) * 0.24, i * 0.7, state.time, 3);
  }
  // Checkerboard hill on the horizon, very slow parallax.
  const hillX = 180 - (state.dist * 0.8 % 1600);
  for (let row = 0; row < 8; row++) {
    for (let col = -row; col <= row; col++) {
      glyph(ctx, (row + col) % 2 ? '#' : '.', hillX + col * 18, 470 - (7 - row) * 17, 16, row % 2 ? PALETTE.bronze : PALETTE.ivory, 0.4, row * 9 + col, state.time, 1);
    }
  }
}

// One parallax layer of ASCII towers scrolling past.
function drawTowerLayer(ctx, state, opts) {
  const scroll = state.dist * PX_PER_M * opts.parallax;
  const spacing = opts.spacing;
  const first = Math.floor(scroll / spacing) - 1;
  const count = Math.ceil(W / spacing) + 3;
  for (let n = 0; n < count; n++) {
    const idx = first + n;
    const x = idx * spacing - scroll;
    const hgt = opts.minH + hash(idx * 3.7 + opts.seed) * (opts.maxH - opts.minH);
    const top = opts.baseY - hgt;
    const bw = spacing - opts.gap;
    const cell = opts.cell;
    const cols = Math.max(3, Math.floor(bw / cell));
    const rows = Math.floor(hgt / (cell * 1.18));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const h = hash(idx * 131 + opts.seed + r * 31 + c * 7);
        if (h < opts.skip) continue;
        const lit = h > 0.72;
        const colour = opts.matrix
          ? (lit ? '#7dff9a' : '#1f9d43')
          : (lit ? (h > 0.9 ? PALETTE.pink : PALETTE.amber) : (r % 3 ? PALETTE.ivory : PALETTE.bronze));
        glyph(ctx, GLYPHS[Math.floor(h * GLYPHS.length)], x + c * cell, top + r * cell * 1.18,
          cell, colour, opts.alpha * (0.55 + h * 0.45), idx + r + c, state.time, opts.bob);
      }
    }
    // Bright roofline and facade edges so each tower silhouette reads.
    for (let c = 0; c < cols; c++) {
      glyph(ctx, '=', x + c * cell, top - cell * 0.35, cell, opts.matrix ? '#52ff7a' : PALETTE.amber, opts.alpha * 0.95, idx + c, state.time, opts.bob);
    }
    for (let r2 = 0; r2 < rows; r2 += 2) {
      glyph(ctx, '|', x - cell * 0.32, top + r2 * cell * 1.18, cell, opts.matrix ? '#52ff7a' : PALETTE.bronze, opts.alpha * 0.9, idx + r2, state.time, opts.bob);
      glyph(ctx, '|', x + bw - cell * 0.1, top + r2 * cell * 1.18, cell, opts.matrix ? '#52ff7a' : PALETTE.bronze, opts.alpha * 0.9, idx + r2 + 5, state.time, opts.bob);
    }
    if (!opts.detail) continue;
    // Rooftop water tank, blinking antenna, laundry line.
    glyph(ctx, '[=]', x + bw * 0.3, top - cell * 0.55, cell * 0.95, opts.matrix ? '#2ee65c' : PALETTE.bronze, opts.alpha, idx, state.time, 2);
    const ax = x + bw * 0.72;
    glyph(ctx, '|', ax, top - cell * 0.7, cell, opts.matrix ? '#7dff9a' : PALETTE.ivory, opts.alpha * 0.9, idx, state.time, 1);
    const blink = Math.sin(state.time * 4 + idx * 1.7) > 0.2;
    glyph(ctx, blink ? '*' : '.', ax, top - cell * 1.65, cell, PALETTE.red, blink ? 1 : 0.35, idx * 2, state.time, 1);
    if (hash(idx * 7.3 + opts.seed) > 0.45) {
      glyph(ctx, '~^~^~', x + bw * 0.45, top - cell * 0.15, cell * 0.8, opts.matrix ? '#7dff9a' : PALETTE.pink, opts.alpha * 0.85, idx * 3, state.time, 2.5);
    }
    // Vertical neon sign on the facade.
    if (hash(idx * 5.1 + opts.seed) > 0.32) {
      const word = SIGNS[Math.abs(idx + opts.seed) % SIGNS.length];
      [...word].forEach((ch, i) => {
        glyph(ctx, ch, x + bw - cell * 0.4, top + cell * (1.3 + i * 1.28), cell * 1.02,
          opts.matrix ? '#7dff9a' : (idx % 2 ? PALETTE.pink : PALETTE.amber), Math.min(1, opts.alpha + 0.18), idx + i, state.time, 2);
      });
    }
  }
}

function drawRooftops(ctx, state, matrix) {
  // Fast near rooftops and alley lamps along the bottom.
  const scroll = state.dist * PX_PER_M;
  for (let i = 0; i < 90; i++) {
    const x = ((i * 47 - scroll) % 1350 + 1350) % 1350 - 40;
    const y = 628 + hash(i * 3) * 66;
    glyph(ctx, i % 4 ? '#' : '=', x, y, 17, matrix ? '#1f9d43' : PALETTE.bronze, 0.5 + hash(i) * 0.4, i, state.time, 1.5);
    if (i % 6 === 0) glyph(ctx, '.', x + 12, y - 18, 15, PALETTE.amber, 0.9, i * 2, state.time, 1);
  }
  ctx.fillStyle = matrix ? 'rgba(2,20,6,0.55)' : 'rgba(10,5,2,0.5)';
  ctx.fillRect(0, 668, W, 52);
}

function drawPathway(ctx, points) {
  if (points.length < 2) return;
  ctx.save();
  ctx.fillStyle = PALETTE.amber;
  ctx.shadowColor = PALETTE.amber; ctx.shadowBlur = 16;
  for (let s = 0; s < points.length - 1; s++) {
    const a = points[s], b = points[s + 1];
    const steps = Math.max(2, Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 21));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * -8, 6.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}

function drawGate(ctx, state, gate, golden) {
  const p = screenPos(state, gate, state.dist);
  if (!p) return;
  const rx = golden ? 53 : 44, ry = golden ? 136 : 118;
  ctx.save();
  ctx.strokeStyle = golden ? '#ffd24d' : PALETTE.pink;
  ctx.lineWidth = golden ? 13 : 11;
  ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = PALETTE.ivory; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, rx * 0.8, ry * 0.88, 0, state.time * 1.4, state.time * 1.4 + Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  // Chevron guides pointing through the hoop.
  ctx.fillStyle = golden ? '#ffd24d' : PALETTE.pink;
  ctx.font = 'bold 32px monospace'; ctx.textAlign = 'center';
  ctx.fillText('>', p.x - rx - 22, p.y + 9);
  ctx.fillText('>', p.x + rx + 22, p.y + 9);
  if (golden) {
    ctx.fillStyle = '#ffd24d'; ctx.font = 'bold 24px monospace';
    ctx.fillText('MATRIX', p.x, p.y - ry - 16);
  }
  ctx.restore();
}

export function drawCity(ctx, state) {
  drawSky(ctx, state);
  drawTowerLayer(ctx, state, { parallax: 0.22, spacing: 118, gap: 16, baseY: 640, minH: 190, maxH: 360, cell: 15, alpha: 0.34, skip: 0.11, bob: 2.6, seed: 11, detail: false });
  drawTowerLayer(ctx, state, { parallax: 0.5, spacing: 152, gap: 20, baseY: 668, minH: 230, maxH: 440, cell: 18, alpha: 0.62, skip: 0.05, bob: 2, seed: 47, detail: true });
  // Pathway from the plane through the next gates.
  const ahead = state.route.gates.filter((g) => g.hit === null && g.dist > state.dist).slice(0, 4);
  const pts = [{ x: PLANE_X + 70, y: screenY(state.plane.y) }];
  ahead.forEach((g) => { const p = screenPos(state, g, state.dist); if (p) pts.push(p); });
  drawPathway(ctx, pts);
  ahead.slice(0, 3).reverse().forEach((g) => drawGate(ctx, state, g, false));
  state.route.rings.forEach((r) => { if (!r.used && r.dist > state.dist) drawGate(ctx, state, r, true); });
  state.route.letters.forEach((l) => {
    if (l.taken) return;
    const p = screenPos(state, l, state.dist); if (!p) return;
    glyph(ctx, l.star ? '*' : '@', p.x, p.y, 50, l.star ? '#ffd24d' : PALETTE.ivory, 0.95, l.dist, state.time, 4);
  });
  state.route.hazards.forEach((hz) => {
    if (hz.done) return;
    const p = screenPos(state, hz, state.dist); if (!p) return;
    if (hz.kind === 'antenna') {
      glyph(ctx, 'Y', p.x, p.y, 40, PALETTE.red, 0.95, hz.dist, state.time, 1);
      glyph(ctx, '|', p.x, p.y + 34, 30, PALETTE.ivory, 0.7, hz.dist, state.time, 1);
      glyph(ctx, '|', p.x, p.y + 66, 30, PALETTE.ivory, 0.5, hz.dist, state.time, 1);
    } else {
      glyph(ctx, '~^~^~', p.x, p.y, 30, PALETTE.red, 0.95, hz.dist, state.time, 3);
      glyph(ctx, '|', p.x - 42, p.y + 30, 26, PALETTE.ivory, 0.6, hz.dist, state.time, 1);
      glyph(ctx, '|', p.x + 42, p.y + 30, 26, PALETTE.ivory, 0.6, hz.dist, state.time, 1);
    }
  });
  drawTowerLayer(ctx, state, { parallax: 1, spacing: 196, gap: 30, baseY: 730, minH: 90, maxH: 210, cell: 21, alpha: 0.92, skip: 0.06, bob: 1.4, seed: 83, detail: true });
  drawRooftops(ctx, state, false);
  // Occasional Kai Tak jet crossing the sky.
  const jetT = (state.time % 17) / 17;
  if (jetT < 0.45) glyph(ctx, '-<O>-', -80 + jetT * 3000, 132 + Math.sin(jetT * 9) * 16, 24, PALETTE.ivory, 0.75, 4, state.time, 1);
}

export function drawMatrix(ctx, state) {
  ctx.fillStyle = '#020a03'; ctx.fillRect(0, 0, W, H);
  // Character rain, sparse in the flight band, denser above and below.
  for (let col = 0; col < 80; col++) {
    const x = col * 16 + 8;
    const speed = 140 + hash(col) * 260;
    for (let i = 0; i < 15; i++) {
      const y = ((hash(col * 7 + i) * H + state.time * speed + i * 51) % (H + 60)) - 30;
      const band = Math.abs(y - H * 0.485) / (H * 0.485);
      if (band < 0.42 && hash(col * 31 + i) < 0.66) continue;
      const ch = RAIN[Math.floor(hash(col * 13 + i + Math.floor(state.time * 3)) * RAIN.length)];
      glyph(ctx, ch, x + Math.sin(state.time + col) * 3, y, 17, i === 0 ? '#d8ffd8' : '#2ee65c', 0.13 + band * 0.55, col + i, state.time, 0);
    }
  }
  const mState = { ...state, dist: state.matrixDist };
  drawTowerLayer(ctx, mState, { parallax: 0.3, spacing: 132, gap: 18, baseY: 648, minH: 220, maxH: 420, cell: 16, alpha: 0.4, skip: 0.09, bob: 1.6, seed: 19, detail: false, matrix: true });
  drawTowerLayer(ctx, mState, { parallax: 0.62, spacing: 168, gap: 24, baseY: 686, minH: 180, maxH: 380, cell: 19, alpha: 0.66, skip: 0.05, bob: 1.4, seed: 59, detail: true, matrix: true });
  const ahead = state.orbs.filter((o) => !o.glitch && !o.taken && !o.passed && o.dist > state.matrixDist).slice(0, 7);
  const pts = [{ x: PLANE_X + 80, y: screenY(state.plane.y) }];
  ahead.forEach((o) => { const p = screenPos(state, o, state.matrixDist); if (p) pts.push(p); });
  drawPathway(ctx, pts);
  state.obstacles.forEach((ob) => {
    if (ob.done) return;
    const p = screenPos(state, ob, state.matrixDist); if (!p) return;
    const label = ob.kind === 'antenna' ? 'Y' : ob.kind === 'block' ? '[X]' : '[!]';
    glyph(ctx, '!', p.x, p.y - 52, 30, PALETTE.red, 1, ob.dist, state.time, 0);
    glyph(ctx, label, p.x, p.y, 42, ob.kind === 'block' ? PALETTE.red : '#7dff9a', 0.95, ob.dist, state.time, 1);
    if (ob.kind === 'antenna') glyph(ctx, '|', p.x, p.y + 38, 30, '#7dff9a', 0.7, ob.dist, state.time, 1);
  });
  [...state.orbs].reverse().forEach((orb) => {
    if (orb.taken || orb.passed) return;
    const p = screenPos(state, orb, state.matrixDist); if (!p) return;
    ctx.save();
    ctx.shadowBlur = 20; ctx.shadowColor = orb.glitch ? PALETTE.red : '#ffd24d';
    ctx.fillStyle = orb.glitch ? PALETTE.red : '#ffd24d';
    ctx.beginPath(); ctx.arc(p.x, p.y, orb.glitch ? 15 : 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath(); ctx.arc(p.x - 5, p.y - 5, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  });
  if (ahead[0]) {
    const p = screenPos(state, ahead[0], state.matrixDist);
    if (p) glyph(ctx, 'v', p.x, p.y - 44, 32, '#ffd24d', 0.7 + Math.sin(state.time * 7) * 0.3, 1, state.time, 4);
  }
  drawTowerLayer(ctx, mState, { parallax: 1, spacing: 210, gap: 36, baseY: 738, minH: 80, maxH: 190, cell: 21, alpha: 0.9, skip: 0.07, bob: 1.2, seed: 97, detail: true, matrix: true });
  drawRooftops(ctx, mState, true);
}
