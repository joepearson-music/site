import React from "react";
import { Cell, inView, pens, Progression, same } from "./chordBabelModel";

type Props = {
  center: Cell;
  size: number;
  lines: Progression[];
  active: number;
  hover: Cell | null;
  preview: { from: Cell; to: Cell } | null;
};

const keyOf = (point: Cell) => point.x + "," + point.y;

// One cell is 100 SVG units. The dots sit below the type, with room for
// neighboring colors when several progressions use the very same chord.
export default function BabelPaths({ center, size, lines, active, preview, hover }: Props) {
  const owners = new Map<string, number[]>();
  const strokes = lines.map(({ points }, pen) => {
    const nodes = new Map<string, Cell>();
    points.forEach(point => {
      if (inView(point, center, size)) nodes.set(keyOf(point), point);
    });
    nodes.forEach((_, id) => owners.set(id, [...(owners.get(id) ?? []), pen]));
    return { pen, nodes, points };
  });
  const scale = Math.pow(size / 8, .38);
  const radius = 4.7 * scale;
  const width = 2.5 * scale;
  const head = 10 * scale;
  const anchor = (point: Cell, pen: number) => {
    const users = owners.get(keyOf(point));
    const shift = users?.includes(pen) ? (users.indexOf(pen) - (users.length - 1) / 2) * Math.min(13, 2.4 * radius) : 0;
    return {
      x: (point.x - center.x + size / 2) * 100 + 50 + shift,
      y: (point.y - center.y + size / 2) * 100 + 78,
    };
  };

  function arrow(from: Cell, to: Cell, pen: number, index: number) {
    const a = anchor(from, pen);
    const b = anchor(to, pen);
    const side = size * 100;
    // Keep crossing segments even when neither endpoint is on screen.
    if (Math.max(a.x, b.x) < 0 || Math.min(a.x, b.x) > side ||
        Math.max(a.y, b.y) < 0 || Math.min(a.y, b.y) > side) return null;
    const d = same(from, to)
      ? `M${a.x} ${a.y} c42 -30 42 30 0 0`
      : `M${a.x} ${a.y} L${b.x} ${b.y}`;
    return <path key={index} d={d} fill="none" stroke={pens[pen].ink} strokeWidth={width}
      markerEnd={`url(#babel-arrow-${pen})`} />;
  }

  const ordered = [...strokes.filter(s => s.pen !== active), strokes[active]];
  return (
    <svg className="babel-paths" aria-hidden="true" viewBox={`0 0 ${size * 100} ${size * 100}`}>
      <defs>
        {pens.map(({ ink }, i) => (
          <marker key={i} id={`babel-arrow-${i}`} orient="auto" markerUnits="userSpaceOnUse"
            markerWidth={head} markerHeight={head} refX={head + radius + width} refY={head / 2}>
            <path d={`M0 0 L${head} ${head / 2} L0 ${head} L${head * .22} ${head / 2} Z`} fill={ink} />
          </marker>
        ))}
      </defs>
      {hover && <rect x={(hover.x - center.x + size / 2) * 100} y={(hover.y - center.y + size / 2) * 100}
        width="100" height="100" fill={pens[active].ink} fillOpacity=".10" />}
      {ordered.map(({ pen, points }) => (
        <g key={pen}>
          {points.map((to, i) => i > 0 && arrow(points[i - 1], to, pen, i))}
        </g>
      ))}
      {preview && <circle cx={anchor(preview.from, active).x} cy={anchor(preview.from, active).y}
        r={radius} fill={pens[active].ink} />}
      {preview && !same(preview.from, preview.to) &&
        <g strokeDasharray={`${width * 2} ${width * 2}`}>{arrow(preview.from, preview.to, active, -1)}</g>}
      {ordered.map(({ pen, nodes, points }) => (
        <g key={pen} fill={pens[pen].ink}>
          {Array.from(nodes, ([id, point]) => {
            const { x, y } = anchor(point, pen);
            const last = pen === active && same(points[points.length - 1], point);
            return (
              <g key={id}>
                <circle cx={x} cy={y} r={radius} />
                {last && <circle cx={x} cy={y} r={radius * 1.65} fill="none" stroke={pens[pen].ink} strokeWidth={width * .6} />}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
