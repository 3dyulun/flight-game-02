// HUD, instruments, tutorial, speech and end screens. Big backed panels so
// altitude, speed and heading read at a glance in a shrunk screenshot.
import { W, H, PALETTE, ROUTE_METRES, STAGES, clamp } from './config.js';

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.save();
  ctx.globalAlpha = alpha; ctx.fillStyle = '#120b05';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.globalAlpha = 0.9; ctx.strokeStyle = PALETTE.bronze; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}
function text(ctx, s, x, y, size, colour = PALETTE.ivory, align = 'left', bold = true) {
  ctx.fillStyle = colour;
  ctx.font = `${bold ? 'bold ' : ''}${size}px monospace`;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

export function drawHud(ctx, state) {
  panel(ctx, 18, 16, 430, 86);
  const hearts = '♥'.repeat(Math.max(0, state.hearts)) + '·'.repeat(Math.max(0, 3 - state.hearts));
  text(ctx, hearts, 36, 52, 30, PALETTE.pink);
  text(ctx, `SCORE ${state.score}`, 150, 52, 26, PALETTE.ivory);
  text(ctx, `COMBO x${state.combo}`, 36, 88, 21, PALETTE.amber);
  // Fever bar.
  ctx.fillStyle = '#3a2410'; ctx.fillRect(190, 70, 230, 16);
  ctx.fillStyle = state.feverT > 0 ? PALETTE.pink : PALETTE.amber;
  ctx.fillRect(190, 70, 230 * clamp(state.feverT > 0 ? state.feverT / 10 : state.fever / 100, 0, 1), 16);
  text(ctx, state.feverT > 0 ? 'FEVER x2' : 'FEVER', 190, 64, 15, PALETTE.ivory);

  panel(ctx, W - 448, 16, 430, 86);
  const stage = STAGES[Math.min(3, Math.floor(state.dist / 500))];
  text(ctx, state.mode === 'matrix' ? 'MATRIX BONUS' : stage.toUpperCase(), W - 36, 50, 23, PALETTE.amber, 'right');
  text(ctx, `${Math.floor(state.dist)} / ${ROUTE_METRES} m   GATES ${state.gatesHit}   MAIL ${state.letters}`, W - 36, 86, 20, PALETTE.ivory, 'right');

  // Instruments: altitude, speed, heading, always lit.
  const alt = Math.round(420 + state.plane.y * -180 + Math.sin(state.time) * 4);
  const spd = Math.round(state.speed * 3.2);
  const hdg = Math.round(90 + state.plane.trim * 14);
  panel(ctx, 18, H - 92, 392, 74);
  text(ctx, `ALT ${alt} ft`, 36, H - 44, 24, '#9fe8ff');
  text(ctx, `SPD ${spd} kt`, 196, H - 44, 24, '#9fe8ff');
  panel(ctx, W - 250, H - 92, 232, 74);
  text(ctx, `HDG ${String(hdg).padStart(3, '0')}°`, W - 36, H - 44, 24, '#9fe8ff', 'right');
  // Route progress.
  ctx.fillStyle = '#3a2410'; ctx.fillRect(430, H - 58, 420, 12);
  ctx.fillStyle = PALETTE.amber; ctx.fillRect(430, H - 58, 420 * clamp(state.dist / ROUTE_METRES, 0, 1), 12);
  text(ctx, 'KAI TAK', 430, H - 66, 14, PALETTE.dim);
  text(ctx, 'GOLD LETTER', 850, H - 66, 14, PALETTE.dim, 'right');

  if (state.mode === 'matrix') {
    panel(ctx, W / 2 - 240, 112, 480, 92, 0.82);
    text(ctx, `${Math.ceil(state.matrixT)}`, W / 2 - 120, 178, 58, '#7dff9a', 'center');
    text(ctx, `CHAIN x${state.chain}`, W / 2 + 105, 178, 42, '#ffd24d', 'center');
    ctx.fillStyle = '#123d1c'; ctx.fillRect(W / 2 - 220, 188, 440, 10);
    ctx.fillStyle = state.matrixT < 5 && Math.sin(state.time * 10) > 0 ? PALETTE.red : '#39ff6a';
    ctx.fillRect(W / 2 - 220, 188, 440 * clamp(state.matrixT / 20, 0, 1), 10);
  }
  if (state.bannerT > 0) {
    panel(ctx, W / 2 - 330, 118, 660, 64, 0.8);
    text(ctx, state.banner, W / 2, 160, 34, PALETTE.amber, 'center');
  }
  if (state.dist < 860 && state.mode === 'city') {
    panel(ctx, W / 2 - 460, H - 190, 920, 78, 0.86);
    text(ctx, 'HOLD to climb, release to glide, drag to steer, follow the gold dots', W / 2, H - 142, 22, PALETTE.ivory, 'center');
    text(ctx, 'Thread the big gates for combo and fever, golden ring opens Matrix', W / 2, H - 114, 20, '#ffd24d', 'center');
  }
  if (state.speechT > 0) {
    const left = state.speechSide < 0;
    panel(ctx, left ? 24 : W - 344, 150, 320, 58, 0.85);
    text(ctx, state.speech, left ? 44 : W - 324, 188, 20, PALETTE.ivory);
  }
  state.floaters.forEach((f) => text(ctx, f.text, f.x, f.y, 26, f.colour, 'center'));
  text(ctx, state.paused ? 'PAUSED, P to resume' : 'P pause   M sound   R restart', W / 2, 34, 16, PALETTE.dim, 'center', false);
}

export function drawEnd(ctx, state) {
  ctx.fillStyle = 'rgba(10,5,2,0.62)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 380, 128, 760, 452, 0.92);
  const won = state.mode === 'win';
  text(ctx, won ? 'GOLD LETTER DELIVERED' : 'SORTIE OVER', W / 2, 205, 44, PALETTE.amber, 'center');
  text(ctx, '九龍城天空郵差', W / 2, 248, 30, PALETTE.ivory, 'center');
  const stars = won ? (state.score > 7000 ? 3 : state.score > 4500 ? 2 : 1) : 0;
  text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), W / 2, 312, 54, '#ffd24d', 'center');
  const lines = [
    `SCORE ${state.score}    BEST ${state.best}`,
    `GATES ${state.gatesHit}    MAIL ${state.letters}    BEST COMBO x${state.bestCombo}`,
    `BEST ORB CHAIN x${state.bestChain}    MATRIX RUNS ${state.matrixRuns}`,
    `DISTANCE ${Math.floor(state.dist)} m    HEARTS ${state.hearts}`,
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 372 + i * 42, 24, PALETTE.ivory, 'center'));
  text(ctx, 'Press R or tap to fly again', W / 2, 548, 22, PALETTE.amber, 'center');
}
