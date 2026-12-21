// Route generation for side-scrolling flight: gates, letters, hazards, rings.
// Objects carry dist in metres and y in -1..1 altitude; x is screen-derived.
import { GOLD_RINGS, ROUTE_METRES, seeded } from './config.js';

export function buildRoute() {
  const rnd = seeded(20261220);
  const gates = [];
  let gy = 0;
  for (let d = 130, i = 0; d < ROUTE_METRES - 60; d += 104 + rnd() * 28, i++) {
    gy = Math.max(-0.48, Math.min(0.48, gy + (rnd() * 2 - 1) * 0.5));
    gates.push({ dist: d, y: gy, hit: null, id: i });
  }
  const letters = [];
  for (let d = 180; d < ROUTE_METRES - 80; d += 150 + rnd() * 80) {
    letters.push({ dist: d, y: (rnd() * 2 - 1) * 0.5, taken: false, star: rnd() < 0.38 });
  }
  const hazards = [];
  for (let d = 520; d < ROUTE_METRES - 100; d += 360 + rnd() * 240) {
    hazards.push({ dist: d, y: (rnd() * 2 - 1) * 0.66, kind: rnd() < 0.5 ? 'antenna' : 'laundry', done: false });
  }
  const rings = GOLD_RINGS.map((dist) => ({ dist, y: 0, used: false }));
  return { gates, letters, hazards, rings };
}

// Orb path for one Matrix run: a winding readable line, glitch orbs beside it.
export function buildOrbField() {
  const rnd = seeded(777);
  const orbs = [];
  for (let i = 0; i < 38; i++) {
    const y = Math.sin(i * 0.58) * 0.46;
    orbs.push({ dist: 60 + i * 40, y, taken: false, passed: false, glitch: false });
    if (i % 6 === 4) {
      orbs.push({ dist: 60 + i * 40 + 18, y: y + (rnd() < 0.5 ? -0.82 : 0.82), taken: false, passed: false, glitch: true });
    }
  }
  const obstacles = [];
  for (let i = 0; i < 7; i++) {
    const pathY = Math.sin(((190 + i * 180 - 60) / 40) * 0.58) * 0.46;
    obstacles.push({
      dist: 190 + i * 180,
      y: Math.max(-0.9, Math.min(0.9, pathY + (i % 2 ? -0.92 : 0.92))),
      kind: ['antenna', 'block', 'sign'][i % 3], done: false,
    });
  }
  return { orbs, obstacles };
}
