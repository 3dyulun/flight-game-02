// Route generation for side-scrolling flight: gates, letters, hazards, rings.
// Objects carry dist in metres and y in -1..1 altitude; x is screen-derived.
import { GOLD_RINGS, ROUTE_METRES, seeded } from './config.js';

export function buildRoute() {
  const rnd = seeded(20261220);
  const gates = [];
  let gy = 0;
  for (let d = 150, i = 0; d < ROUTE_METRES - 60; d += 118 + rnd() * 36, i++) {
    gy = Math.max(-0.55, Math.min(0.55, gy + (rnd() * 2 - 1) * 0.62));
    gates.push({ dist: d, y: gy, hit: null, id: i });
  }
  const letters = [];
  for (let d = 230; d < ROUTE_METRES - 80; d += 210 + rnd() * 120) {
    letters.push({ dist: d, y: (rnd() * 2 - 1) * 0.62, taken: false, star: rnd() < 0.3 });
  }
  const hazards = [];
  for (let d = 360; d < ROUTE_METRES - 100; d += 300 + rnd() * 220) {
    hazards.push({ dist: d, y: (rnd() * 2 - 1) * 0.72, kind: rnd() < 0.5 ? 'antenna' : 'laundry', done: false });
  }
  const rings = GOLD_RINGS.map((dist) => ({ dist, y: 0, used: false }));
  return { gates, letters, hazards, rings };
}

// Orb path for one Matrix run: a winding readable line, glitch orbs beside it.
export function buildOrbField() {
  const rnd = seeded(777);
  const orbs = [];
  for (let i = 0; i < 34; i++) {
    const y = Math.sin(i * 0.58) * 0.52;
    orbs.push({ dist: 60 + i * 42, y, taken: false, passed: false, glitch: false });
    if (i % 6 === 4) {
      orbs.push({ dist: 60 + i * 42 + 18, y: y + (rnd() < 0.5 ? -0.78 : 0.78), taken: false, passed: false, glitch: true });
    }
  }
  const obstacles = [];
  for (let i = 0; i < 7; i++) {
    const pathY = Math.sin(((190 + i * 180 - 60) / 42) * 0.58) * 0.52;
    obstacles.push({
      dist: 190 + i * 180,
      y: Math.max(-0.85, Math.min(0.85, pathY + (i % 2 ? -0.85 : 0.85))),
      kind: ['antenna', 'block', 'sign'][i % 3], done: false,
    });
  }
  return { orbs, obstacles };
}
