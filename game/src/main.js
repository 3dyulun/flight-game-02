// Kowloon City Sky Courier: side-scrolling flight through an ASCII Walled City,
// 8-bit plane, golden rings into a 20 second Matrix orb chain.
import { W, H, ROUTE_METRES, STAGES, clamp, lerp } from './config.js';
import { buildRoute, buildOrbField } from './world.js';
import { drawCity, drawMatrix, PLANE_X, screenY } from './render.js';
import { drawPixelPlane, drawCharacterCraft } from './plane.js';
import { drawHud, drawEnd } from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const CHEERS = ['Cat: gate clear!', 'Shark: nice line!', 'Cat: mail is safe!', 'Shark: keep threading!'];

function freshState() {
  return {
    mode: 'city', time: 0, dist: 0, speed: 20, score: 0, hearts: 3,
    plane: { y: 0, ty: 0, pitch: 0, trim: 0 },
    combo: 0, bestCombo: 0, fever: 0, feverT: 0, gatesHit: 0, letters: 0,
    route: buildRoute(), orbs: [], obstacles: [], matrixDist: 0, matrixT: 0,
    chain: 0, bestChain: 0, matrixRuns: 0, invuln: 0, slow: 0,
    banner: '', bannerT: 0, speech: '', speechT: 0, speechSide: -1, stage: 0,
    floaters: [], paused: false, sound: true, best: Number(localStorage.getItem('kcc-best') || 0),
  };
}
let state = freshState();
let audio = null;
function beep(freq, dur = 0.09, type = 'sine', gain = 0.04) {
  if (!state.sound || params.has('autotest') || params.has('shot')) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}
function say(text) {
  state.speech = text; state.speechT = 2.2; state.speechSide = -state.speechSide;
}
function banner(text) { state.banner = text; state.bannerT = 2.4; }
function floater(text, colour = '#ffd24d') {
  state.floaters.push({ text, x: PLANE_X + 150 + (Math.random() * 120 - 60), y: screenY(state.plane.y) - 90, colour, t: 1.1 });
}
function addScore(points) { state.score += Math.round(points * (state.feverT > 0 ? 2 : 1)); }

function enterMatrix() {
  const field = buildOrbField();
  state.orbs = field.orbs; state.obstacles = field.obstacles;
  state.mode = 'matrix'; state.matrixDist = 0; state.matrixT = 20; state.chain = 0;
  state.matrixRuns++; banner('MATRIX ORB CHAIN, 20 SECONDS'); say('Shark: chain the orbs!');
  beep(880, 0.18, 'square', 0.05);
}
function exitMatrix() {
  state.mode = 'city'; state.bestChain = Math.max(state.bestChain, state.chain);
  banner('BACK TO KOWLOON CITY'); say('Cat: bonus banked!');
  beep(660, 0.16, 'square', 0.05);
}

function crossCity(prev, now) {
  for (const gate of state.route.gates) {
    if (gate.hit === null && prev < gate.dist && now >= gate.dist) {
      const d = Math.abs(state.plane.y - gate.y);
      if (d < 0.68) {
        gate.hit = true; state.gatesHit++; state.combo++;
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.fever = Math.min(100, state.fever + 32);
        addScore(150); floater(`+150 GATE x${state.combo}`); beep(720);
        if (state.combo === 1 || state.combo === 3) say(CHEERS[state.combo === 1 ? 0 : 1]);
        if (state.fever >= 100 && state.feverT <= 0) { state.feverT = 10; banner('FEVER, DOUBLE POINTS'); say('Shark: fever!'); }
      } else {
        gate.hit = false; state.combo = 0; floater('MISS', '#ff8f8f'); beep(180, 0.12, 'sawtooth', 0.03);
      }
    }
  }
  for (const ring of state.route.rings) {
    if (!ring.used && prev < ring.dist && now >= ring.dist) {
      ring.used = true;
      if (Math.abs(state.plane.y - ring.y) < 0.84) enterMatrix();
    }
  }
  for (const letter of state.route.letters) {
    if (!letter.taken && prev < letter.dist && now >= letter.dist &&
        Math.abs(state.plane.y - letter.y) < 0.56) {
      letter.taken = true; state.letters++; addScore(350);
      floater(letter.star ? '+350 STAR MAIL' : '+350 MAIL');
      if (letter.star && state.hearts < 3) { state.hearts++; floater('+1 HEART', '#ff8fb5'); }
      beep(980);
    }
  }
  for (const hz of state.route.hazards) {
    if (!hz.done && prev < hz.dist && now >= hz.dist) {
      hz.done = true;
      const d = Math.abs(state.plane.y - hz.y);
      if (d < 0.18 && state.invuln <= 0) {
        state.hearts--; state.invuln = 1.6; state.slow = 1.1; state.combo = 0;
        floater('CLIPPED IT', '#ff4b4b'); say('Cat: ouch, steady!'); beep(140, 0.2, 'sawtooth', 0.05);
        if (state.hearts <= 0) endRun(false);
      } else if (d < 0.58) { addScore(100); floater('+100 CLOSE'); }
    }
  }
}

function crossMatrix(prev, now) {
  for (const orb of state.orbs) {
    if (orb.taken || orb.passed || !(prev < orb.dist && now >= orb.dist)) continue;
    const d = Math.abs(state.plane.y - orb.y);
    if (orb.glitch) {
      orb.passed = true;
      if (d < 0.21) { state.chain = 0; floater('GLITCH, CHAIN LOST', '#ff4b4b'); beep(160, 0.16, 'square', 0.04); }
    } else if (d < 0.58) {
      orb.taken = true; state.chain++;
      state.bestChain = Math.max(state.bestChain, state.chain);
      addScore(75 * state.chain); floater(`+${75 * state.chain} CHAIN x${state.chain}`, '#7dff9a');
      beep(620 + state.chain * 45, 0.08, 'square', 0.035);
    } else {
      orb.passed = true;
      if (state.chain > 0) floater('CHAIN LOST', '#ff8f8f');
      state.chain = 0;
    }
  }
  for (const ob of state.obstacles) {
    if (ob.done || !(prev < ob.dist && now >= ob.dist)) continue;
    ob.done = true;
    const d = Math.abs(state.plane.y - ob.y);
    if (d < 0.21) {
      state.chain = 0; state.slow = 1.2; floater('OBSTACLE, CHAIN LOST', '#ff4b4b'); beep(150, 0.18, 'sawtooth', 0.04);
    } else if (d < 0.52) floater('CLOSE DODGE', '#7dff9a');
  }
}

function endRun(won) {
  state.mode = won ? 'win' : 'over';
  state.best = Math.max(state.best, state.score);
  localStorage.setItem('kcc-best', String(state.best));
  if (won) say('Cat and Shark: delivered!');
}

export function update(dt) {
  if (state.paused || state.mode === 'win' || state.mode === 'over') return;
  state.time += dt;
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.speechT = Math.max(0, state.speechT - dt);
  state.invuln = Math.max(0, state.invuln - dt);
  state.slow = Math.max(0, state.slow - dt);
  state.feverT = Math.max(0, state.feverT - dt);
  state.floaters = state.floaters.filter((f) => (f.t -= dt) > 0);
  state.floaters.forEach((f) => { f.y -= dt * 46; });

  const p = state.plane;
  const keys = input.keys;
  // Hold to climb, release to glide down, drag to steer, arrows trim speed.
  if (input.dragging) {
    // ty follows the pointer directly.
  } else if (keys.up || input.holding) {
    p.ty -= dt * 1.55;
  } else if (keys.down) {
    p.ty += dt * 1.6;
  } else if (!input.autopilot) {
    p.ty += dt * 0.42;
  }
  if (keys.left) p.trim = clamp(p.trim - dt * 1.6, -1, 1);
  if (keys.right) p.trim = clamp(p.trim + dt * 1.6, -1, 1);
  p.ty = clamp(p.ty, -1, 1);
  const oldY = p.y;
  p.y = lerp(p.y, p.ty, Math.min(1, dt * 6.5));
  p.pitch = lerp(p.pitch, clamp((oldY - p.y) / Math.max(dt, 0.001) * 0.85, -1, 1), Math.min(1, dt * 8));

  const stage = Math.min(3, Math.floor(state.dist / 500));
  if (stage !== state.stage && state.mode === 'city') { state.stage = stage; banner(STAGES[stage].toUpperCase()); }
  state.speed = (20.5 + stage * 2.2) * (1 + state.plane.trim * 0.18) * (state.slow > 0 ? 0.55 : 1);

  if (state.mode === 'matrix') {
    const prev = state.matrixDist;
    state.matrixDist += (state.speed + 9.5) * dt;
    state.matrixT -= dt;
    crossMatrix(prev, state.matrixDist);
    if (state.matrixT <= 0) exitMatrix();
    return;
  }
  const prev = state.dist;
  state.dist += state.speed * dt;
  state.score += Math.round(state.speed * dt);
  crossCity(prev, state.dist);
  if (state.mode === 'city' && state.dist >= ROUTE_METRES) endRun(true);
}

function draw() {
  if (state.mode === 'matrix') drawMatrix(ctx, state);
  else drawCity(ctx, state);
  const px = PLANE_X + state.plane.trim * 46;
  const py = screenY(state.plane.y);
  const blink = state.invuln > 0 && Math.sin(state.time * 24) > 0;
  if (!blink) {
    if (state.mode === 'matrix') drawCharacterCraft(ctx, px, py, 12, state.plane.pitch, state.time);
    else drawPixelPlane(ctx, px, py, 12.4, state.plane.pitch, state.feverT > 0, state.time);
  }
  drawHud(ctx, state);
  if (state.mode === 'win' || state.mode === 'over') drawEnd(ctx, state);
}

const input = { keys: { left: false, right: false, up: false, down: false }, holding: false, dragging: false, autopilot: false };
let downAt = null;
function pointerY(e) {
  const r = canvas.getBoundingClientRect();
  return clamp(((e.clientY - r.top) / r.height - 0.485) / 0.257, -1, 1);
}
canvas.addEventListener('pointerdown', (e) => {
  if (state.mode === 'win' || state.mode === 'over') { state = freshState(); return; }
  input.holding = true;
  downAt = { x: e.clientX, y: e.clientY };
});
canvas.addEventListener('pointermove', (e) => {
  if (!input.holding || !downAt) return;
  if (Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 26) input.dragging = true;
  if (input.dragging) state.plane.ty = pointerY(e);
});
const release = () => { input.holding = false; input.dragging = false; downAt = null; };
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', release);
addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') input.keys.left = true;
  if (k === 'arrowright' || k === 'd') input.keys.right = true;
  if (k === 'arrowup' || k === 'w' || k === ' ') input.keys.up = true;
  if (k === 'arrowdown' || k === 's') input.keys.down = true;
  if (k === 'p') state.paused = !state.paused;
  if (k === 'm') state.sound = !state.sound;
  if (k === 'r') state = freshState();
});
addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') input.keys.left = false;
  if (k === 'arrowright' || k === 'd') input.keys.right = false;
  if (k === 'arrowup' || k === 'w' || k === ' ') input.keys.up = false;
  if (k === 'arrowdown' || k === 's') input.keys.down = false;
});

// Staged screenshot states and the headless autotest controller.
function stageShot(name) {
  state = freshState();
  if (name === 'start') {
    state.dist = 96; state.score = 420; state.combo = 2; state.fever = 42;
    state.plane.y = state.plane.ty = 0.08; state.plane.pitch = 0.35;
    say('Cat: thread the gates!');
  } else if (name === 'mid') {
    state.dist = 812; state.score = 3650; state.combo = 6; state.bestCombo = 6;
    state.feverT = 7; state.gatesHit = 6; state.letters = 3; state.stage = 1;
    state.route.gates.forEach((g) => { if (g.dist < state.dist) g.hit = true; });
    state.plane.y = state.plane.ty = -0.18; state.plane.pitch = 0.45;
    banner('ROOFTOP CANYON'); say('Shark: fever line!');
  } else if (name === 'matrix') {
    state.dist = 640; state.score = 5200; state.combo = 5; state.gatesHit = 5; state.letters = 2;
    enterMatrix();
    state.matrixDist = 430; state.matrixT = 14; state.chain = 8; state.bestChain = 8;
    state.orbs.forEach((o) => { if (!o.glitch && o.dist < state.matrixDist) o.taken = true; });
    state.plane.y = state.plane.ty = -0.05; state.plane.pitch = 0.2; state.bannerT = 0;
  } else if (name === 'win') {
    state.dist = ROUTE_METRES; state.score = 10400; state.gatesHit = 14; state.letters = 6;
    state.bestCombo = 9; state.bestChain = 11; state.matrixRuns = 2; state.hearts = 3;
    state.mode = 'win'; state.best = state.score;
  }
  state.time = 4.2;
  draw();
}

function autopilot() {
  let target = null;
  if (state.mode === 'matrix') {
    target = state.orbs.find((o) => !o.glitch && !o.taken && !o.passed && o.dist > state.matrixDist);
  } else {
    const ring = state.route.rings.find((r) => !r.used && r.dist > state.dist && r.dist - state.dist < 190);
    target = ring || state.route.gates.find((g) => g.hit === null && g.dist > state.dist);
  }
  if (target) state.plane.ty = clamp(target.y, -1, 1);
}
function runAutotest() {
  state = freshState();
  input.autopilot = true;
  let steps = 0;
  while (state.mode !== 'win' && state.mode !== 'over' && steps < 9000) {
    autopilot();
    update(0.05);
    steps++;
  }
  draw();
  const pass = state.mode === 'win' && state.bestChain >= 5 && state.matrixRuns >= 1;
  console.log(`${pass ? 'AUTOTEST PASS' : 'AUTOTEST FAIL'} mode=${state.mode} score=${state.score} gates=${state.gatesHit} bestChain=${state.bestChain} matrixRuns=${state.matrixRuns} hearts=${state.hearts} dist=${Math.floor(state.dist)} steps=${steps}`);
  document.title = pass ? 'AUTOTEST PASS' : 'AUTOTEST FAIL';
}

if (params.has('shot')) {
  stageShot(params.get('shot'));
} else if (params.has('autotest')) {
  runAutotest();
} else {
  banner('KAI TAK APPROACH');
  say('Cat: follow the gold dots!');
  let last = performance.now();
  const frame = (now) => {
    update(Math.min(0.05, (now - last) / 1000));
    last = now;
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
