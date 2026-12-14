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
  symbol?: string;
}

// Keep the symbol legible in the small wheel. Long alterations get their
// own line inside the ring, with the signature always subordinate.
function LiveCenter({ symbol, caption }: { symbol: string; caption?: string }) {
  const split = symbol.length > 7 ? symbol.indexOf("(") : -1;
  const head = split < 0 ? symbol : symbol.slice(0, split);
  const detail = split < 0 ? "" : symbol.slice(split);
  const size = Math.min(80, 412 / Math.max(1, head.length));
  return (
    <g textAnchor="middle" pointerEvents="none">
      <g
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="th-live-symbol"
        fill="#241c18"
        fontFamily="Times New Roman, serif"
      >
        <text x="250" y={(detail ? 204 : 226) + size * 0.32} fontSize={size}>
          {head}
        </text>
        {detail && (
          <text x="250" y="277" fontSize={Math.min(42, 448 / detail.length)}>
            {detail}
          </text>
        )}
      </g>
      <text x="250" y={symbol ? (detail ? 329 : 306) : 261} fill="#685f58" fontSize={symbol ? 26 : 32}>
        Key {caption}
      </text>
    </g>
  );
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
  symbol = "",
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
          a = point(p.i, 167);
        return (
          <g
            key={p.pc}
            role="button"
            tabIndex={0}
            aria-label={actionLabel ? actionLabel(p.pc) : "Select " + label}
            aria-pressed={tonic}
            data-active={compact ? !!n : undefined}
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
              fill={compact && !n ? "#faf9f7" : colors[p.pc]}
              fillOpacity={compact || !root || n ? 1 : 0.035}
              stroke={compact && !n ? "#ded9d4" : "white"}
              strokeWidth={compact ? 1.8 : 3}
              style={compact ? undefined : { transition: "fill-opacity .15s" }}
            />
            <path
              className="circle-wedge"
              d={sector(p.i, 153, 236, true)}
              fill="none"
              stroke={!compact && tonic ? "#241c18" : "transparent"}
              strokeWidth="3"
              pointerEvents="none"
            />
            <text
              x={p.x}
              y={p.y + 8}
              textAnchor="middle"
              fontSize={compact ? 32 : 25}
              fontWeight={(compact ? !!n : tonic) ? 700 : 400}
              fill="#241c18"
              pointerEvents="none"
            >
              {label}
            </text>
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
      {compact && <LiveCenter symbol={symbol} caption={caption} />}
      {!compact && !geometry && root && (
        <>
          <text x="250" y="244" textAnchor="middle" fontSize={40} fontFamily="Times New Roman">
            {root}
          </text>
          <text x="250" y="270" textAnchor="middle" fontSize={17}>
            {caption}
          </text>
        </>
      )}
    </svg>
  );
}
