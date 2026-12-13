import React from "react";
import { mod, pc } from "./circleModel";
import { noteColor } from "./FingerboardDiagram";
import "./CirclePage.css";

const point = (i: number, r: number) => ({
  x: 250 + r * Math.sin((i * Math.PI) / 6),
  y: 250 - r * Math.cos((i * Math.PI) / 6),
});
const sector = (i: number, inner: number, outer: number, highlight = false) => {
  // Keep the three highlight edges inside the wedge so neighbors cannot cover them.
  const half = highlight ? 0.46 : 0.5;
  const a = point(i - half, outer),
    b = point(i + half, outer),
    c = point(i + half, inner),
    d = point(i - half, inner);
  return `M${a.x} ${a.y} A${outer} ${outer} 0 0 1 ${b.x} ${b.y} L${c.x} ${c.y} A${inner} ${inner} 0 0 0 ${d.x} ${d.y}${highlight ? "" : " Z"}`;
};
export const colors = Array.from({ length: 12 }, (_, midi) => noteColor({ midi }));

interface Props {
  title: string;
  root: string;
  caption?: string;
  notes: readonly { pc: number; degree?: string }[];
  order?: "fifths" | "chromatic";
  labelFor: (pc: number) => string;
  selectPitch: (pc: number) => void;
  actionLabel?: (pc: number) => string;
  showDegrees?: boolean;
  geometry?: boolean;
  compact?: boolean;
  markers?: number[];
}

export default function CircleWheel({
  title,
  root,
  caption,
  notes,
  order = "fifths",
  labelFor,
  selectPitch,
  actionLabel,
  showDegrees,
  geometry,
  compact,
  markers,
}: Props) {
  const positions = Array.from({ length: 12 }, (_, i) => ({
    i,
    pc: mod(i * (order === "fifths" ? 7 : 1)),
    ...point(i, 193),
  }));
  const active = positions.filter((p) => notes.some((n) => n.pc === p.pc));
  return (
    <svg viewBox="0 0 500 500" aria-label={title + " pitch circle"}>
      {positions.map((p) => {
        const n = notes.find((n) => n.pc === p.pc),
          tonic = !!root && p.pc === pc(root),
          label = labelFor(p.pc),
          a = point(p.i, markers ? 135 : 167);
        return (
          <g
            key={p.pc}
            role="button"
            tabIndex={0}
            aria-label={actionLabel ? actionLabel(p.pc) : "Select " + label}
            aria-pressed={tonic}
            className="circle-node"
            onClick={() => selectPitch(p.pc)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                selectPitch(p.pc);
              }
            }}
          >
            {actionLabel && <title>{actionLabel(p.pc)}</title>}
            <path
              d={sector(p.i, 150, 239)}
              fill={colors[p.pc]}
              fillOpacity={!root || n ? 1 : 0.035}
              stroke="white"
              strokeWidth="3"
              style={{ transition: "fill-opacity .15s" }}
            />
            <path
              className="circle-wedge"
              d={sector(p.i, 153, 236, true)}
              fill="none"
              stroke={tonic ? "#241c18" : "transparent"}
              strokeWidth="3"
              pointerEvents="none"
            />
            <text
              x={p.x}
              y={p.y + 8}
              textAnchor="middle"
              fontSize={compact ? 32 : 25}
              fontWeight={tonic ? 700 : 400}
              fill="#241c18"
              pointerEvents="none"
            >
              {label}
            </text>
            {markers?.includes(p.pc) && <circle cx={a.x} cy={a.y} r="7" fill="#241c18" />}
            {showDegrees && n && (
              <text x={a.x} y={a.y + 4} textAnchor="middle" fontSize="12" pointerEvents="none">
                {n.degree}
              </text>
            )}
          </g>
        );
      })}
      {geometry && active.length > 1 && (
        <polygon
          points={active
            .map((p) => {
              const a = point(p.i, 125);
              return a.x + "," + a.y;
            })
            .join(" ")}
          fill="#8a3027"
          fillOpacity=".12"
          stroke="#8a3027"
          strokeWidth="2.5"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      )}
      {!geometry && root && (
        <>
          <text
            x="250"
            y="244"
            textAnchor="middle"
            fontSize={compact ? 57 : 40}
            fontFamily="Times New Roman"
          >
            {root}
          </text>
          <text x="250" y={compact ? 286 : 270} textAnchor="middle" fontSize={compact ? 26 : 17}>
            {caption}
          </text>
        </>
      )}
    </svg>
  );
}
