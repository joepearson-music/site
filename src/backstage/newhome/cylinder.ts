export const wrap = (x: number, n: number) => ((x % n) + n) % n;
export const offset = (x: number, n: number) => wrap(x + n / 2, n) - n / 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);

export function measure(width: number, count: number) {
  const phone = width < 600;
  const double = width >= 1024 && count >= 5;
  const active = Math.min(800, width * (phone ? 0.72 : double ? 0.52 : 0.60));
  const gap = Math.max(8, width * (phone ? 0.02 : 0.016));
  const diameter = width * (phone ? 0.215 : double ? 0.122 : 0.165);
  const first = active / 2 + gap + diameter / 2;
  return {
    active, height: active * 9 / 16, radius: width * 0.84,
    diameter, first, second: first + diameter * (double ? 0.85 : 0.95) + gap * 0.75, sides: double ? 2 : 1,
    slope: phone ? 0.36 : 0.49,
  };
}

export function pose(g: ReturnType<typeof measure>, distance: number) {
  const d = Math.abs(distance);
  const step = Math.floor(d) + ease(d % 1);
  const blend = Math.min(1, step);
  const flank = Math.max(0, step - 1);
  const x = Math.sign(distance) * (d <= 1 ? g.first * blend : mix(g.first, g.second, flank));
  const angle = Math.asin(Math.min(1, Math.max(-1, x / g.radius)));
  const z = g.radius * (1 - Math.cos(angle));
  const y = -Math.min(z * g.slope, g.height * 0.5);
  const perspective = 4 * g.radius / (4 * g.radius - z);
  const circle = g.diameter * (1 - 0.30 * flank);
  const width = mix(g.active, circle, blend) * perspective;
  const height = mix(g.height, circle, blend) * perspective;
  const yaw = -angle * 0.55;
  const sx = width / g.active / Math.cos(yaw);
  const sy = height / g.active;
  return {
    x, y, z, yaw, sx, sy, width, height,
    rounding: mix(5, 50, blend),
    opacity: (1 - 0.13 * blend - 0.15 * flank) * Math.min(1, Math.max(0, g.sides + 1 - d)),
    layer: 1000 - Math.round(d * 200),
  };
}
