// Shared tuning for Kowloon City Sky Courier.
export const W = 1280;
export const H = 720;
export const ROUTE_METRES = 2000;
export const STAGES = ['Kai Tak Approach', 'Rooftop Canyon', 'Neon Alley', 'Walled City Finale'];
export const GOLD_RINGS = [640, 1440];
export const PALETTE = {
  ink: '#171008', warm: '#2b1a0c', ivory: '#f0e6d2', bronze: '#c9974f',
  amber: '#ffb84d', pink: '#ff5f9e', red: '#ff4b4b', dim: '#8a6b45',
};
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
// Deterministic hash so the ASCII city is stable frame to frame.
export function hash(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
export function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
