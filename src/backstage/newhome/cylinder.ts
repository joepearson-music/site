// All distances in CSS pixels. W is the full stage width, including the peeks.
export const wrap = (x: number, n: number) => ((x % n) + n) % n;
export const offset = (x: number, n: number) => wrap(x + n / 2, n) - n / 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function measure(width: number, count: number) {
  const phone = width < 600;
  const double = width >= 1024 && count >= 5;
  const active = Math.min(800, width * (phone ? 0.72 : double ? 0.52 : 0.60));
  const gap = Math.max(8, width * (phone ? 0.02 : 0.016));
  const diameter = width * (phone ? 0.215 : double ? 0.122 : 0.165);
  const first = active / 2 + gap + diameter * (phone ? 0.45 : 0.5);
  return {
    active, height: active * 9 / 16, radius: width * 0.84,
    diameter, first, second: first + diameter * 0.85 + gap, sides: double ? 2 : 1,
  };
}

export function pose(g: ReturnType<typeof measure>, distance: number) {
  const d = Math.abs(distance);
  const t = Math.min(1, d);
  // Complementary easing keeps a gap even midway between two equal faces.
  const blend = t * t * (3 - 2 * t);
  const flank = Math.max(0, d - 1);
  const x = Math.sign(distance) * (d <= 1 ? g.first * blend : mix(g.first, g.second, flank));
  const angle = Math.asin(Math.min(1, Math.max(-1, x / g.radius)));
  const z = g.radius * (Math.cos(angle) - 1);
  const perspective = 2 * g.radius / (2 * g.radius - z);
  const circle = g.diameter * (1 - 0.30 * flank);
  const width = mix(g.active, circle, blend) * perspective;
  const height = mix(g.height, circle, blend) * perspective;
  const yaw = angle * 0.55;
  // Project depth explicitly. Compensate yaw so a side portrait stays round.
  const sx = width / g.active / Math.cos(yaw);
  const sy = height / g.active;
  return {
    x, z, yaw, sx, sy, width, height,
    rounding: 50 * blend,
    opacity: (1 - 0.13 * blend - 0.15 * flank) * Math.min(1, Math.max(0, g.sides + 1 - d)),
    layer: 1000 - Math.round(d * 200),
  };
}
