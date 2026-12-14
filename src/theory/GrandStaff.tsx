import React, { useState } from "react";
import { Pitch, Score, high, inKey, label, low, pitch, sortNotes } from "./pitch";

// Leland uses four staff spaces per em. All coordinates are in half-spaces
// scaled by 7. The two staves meet at middle C, written once below treble.
const top = 70,
  bass = 184,
  gap = 14,
  half = gap / 2;
const marks = ["\uE264", "\uE260", "\uE261", "\uE262", "\uE263"];
const pos = (step: number) => (step >= 28 ? top + (38 - step) * half : bass + (26 - step) * half);
const ledgerSteps = (step: number) => {
  const lines: number[] = [];
  if (step === 28) lines.push(28);
  for (let i = 40; i <= step; i += 2) lines.push(i);
  for (let i = 16; i >= step; i -= 2) lines.push(i);
  return lines;
};

// Conventional order and register of accidentals on treble and bass clefs.
// Each successive symbol is a fifth away, wrapped into the clef's register.
export function signatureSteps(fifths: number, isBass: boolean) {
  return Array.from({ length: Math.abs(fifths) }, (_, i) => {
    const line = fifths > 0 ? ((1 + 3 * i) % 7) - 1 : ((3 + 4 * i) % 7) + 1;
    return (isBass ? 24 : 38) - line;
  });
}

function Staff({ fifths, lower = false }: { fifths: number; lower?: boolean }) {
  const y = lower ? bass : top;
  return (
    <g aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M32 ${y + gap * i}H526`} stroke="currentColor" strokeWidth="1.55" />
      ))}
      <text x="41" y={y + (lower ? gap : gap * 3)}>
        {lower ? "\uE062" : "\uE050"}
      </text>
      {signatureSteps(fifths, lower).map((step, i) => (
        <text key={step} data-signature={step} x={92 + i * 16} y={pos(step)}>
          {marks[fifths > 0 ? 3 : 1]}
        </text>
      ))}
    </g>
  );
}

// Alternate notehead sides in adjacent seconds. Group accidentals in
// non-overlapping columns. An adjacent accidental never sits over a note.
function layout(notes: Pitch[], fifths: number) {
  const columns: number[][] = [];
  const splitColumns: number[][] = [];
  function columnFor(bank: number[][], y: number) {
    const index = bank.findIndex((list) => list.every((other) => Math.abs(y - other) >= 43));
    if (index < 0) return bank.push([y]) - 1;
    bank[index].push(y);
    return index;
  }
  let previous = -100,
    shifted = false;
  const heads = notes
    .slice()
    .sort((a, b) => a.step - b.step)
    .map((n) => {
      const y = pos(n.step);
      // Chromatic unisons need an accidental beside each separate head.
      // Put the extra sign/head pairs to the right of the main column.
      if (previous === n.step) {
        return { n, y, shifted: false, column: 0, split: columnFor(splitColumns, y) };
      }
      shifted = previous + 1 === n.step && !shifted && n.step !== 28;
      previous = n.step;
      const showSign =
        n.alter !== inKey(n.step, fifths).alter ||
        notes.some((other) => other !== n && other.step === n.step);
      return { n, y, shifted, column: showSign ? columnFor(columns, y) : -1, split: -1 };
    });
  const left = 92 + 16 * Math.abs(fifths) + columns.length * 24 + 26;
  const anchor = Math.max(left, Math.min(308, 490 - 54 * splitColumns.length));
  return heads.map((h) => {
    const x = anchor + (h.split >= 0 ? 72 + h.split * 54 : h.shifted ? 21 : 0);
    return { ...h, x, signX: (h.split >= 0 ? x : anchor) - 17 - h.column * 24 };
  });
}

interface Props extends Score {
  alter?: number | null;
  onPlace?: (note: Pitch) => void;
  description?: string;
  playing?: number;
}

export default function GrandStaff({ notes, fifths, alter, onPlace, description, melodic, playing }: Props) {
  const [cursor, setCursor] = useState<number | null>(null);
  const at = (step: number) => (alter == null ? inKey(step, fifths) : pitch(step, alter));
  const preview = cursor !== null && onPlace ? at(cursor) : null;
  const visible =
    preview && !notes.some((n) => n.step === preview.step) ? sortNotes([...notes, preview]) : notes;
  // Give every degree of a scale its own horizontal slot and ledger lines.
  const first = 122 + 16 * Math.abs(fifths);
  const positions = melodic
    ? notes.map((n, i) => {
        const x = first + (i * (506 - first)) / Math.max(1, notes.length - 1);
        return {
          n,
          x,
          y: pos(n.step),
          column: n.alter === inKey(n.step, fifths).alter ? -1 : 0,
          signX: x - 14,
        };
      })
    : layout(visible, fifths);
  const ledger = new Map<number, number[]>();
  if (!melodic)
    positions.forEach(({ n, x }) =>
      ledgerSteps(n.step).forEach((s) => ledger.set(s, [...(ledger.get(s) ?? []), x])),
    );
  function pointer(e: React.PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    if (p.x < 85 + Math.abs(fifths) * 16 || p.x > 533) return null;
    const step =
      p.y < 159
        ? Math.max(28, 38 - Math.round((p.y - top) / half))
        : Math.min(27, 26 - Math.round((p.y - bass) / half));
    return step < low || step > high ? null : step;
  }
  const keyControl = (event: React.KeyboardEvent) => {
    if (!onPlace) return;
    const current = cursor ?? notes[0]?.step ?? 28;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      setCursor(Math.max(low, Math.min(high, current + (event.key === "ArrowUp" ? 1 : -1))));
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPlace(at(current));
    }
  };
  return (
    <svg
      className="th-score"
      viewBox="0 -18 540 324"
      role={onPlace ? "group" : "img"}
      tabIndex={onPlace ? 0 : undefined}
      aria-label={description ?? "Grand staff. Use up and down arrows, then Enter to place a note."}
      onFocus={(e) => {
        if (onPlace && e.currentTarget.matches(":focus-visible")) setCursor(notes[0]?.step ?? 28);
      }}
      onBlur={() => setCursor(null)}
      onKeyDown={keyControl}
      onPointerDown={
        onPlace
          ? (e) => {
              if (!e.isPrimary || e.button !== 0 || pointer(e) === null) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              setCursor(pointer(e));
            }
          : undefined
      }
      onPointerMove={
        onPlace
          ? (e) => {
              if (e.isPrimary) setCursor(pointer(e));
            }
          : undefined
      }
      onPointerCancel={() => setCursor(null)}
      onPointerLeave={() => setCursor(null)}
      onPointerUp={
        onPlace
          ? (e) => {
              if (!e.isPrimary || e.button !== 0 || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const step = pointer(e);
              if (step !== null) onPlace(at(step));
              setCursor(null);
            }
          : undefined
      }
    >
      <g className="th-engraving" aria-hidden="true">
        <text x="12" y={bass + 4 * gap} fontSize={bass + 4 * gap - top}>
          {"\uE000"}
        </text>
        <path d={`M32 ${top} V${bass + 4 * gap}`} stroke="currentColor" strokeWidth="2" />
        <Staff fifths={fifths} />
        <Staff lower fifths={fifths} />
        {Array.from(ledger, ([s, xx]) => (
          <path
            key={s}
            d={`M${Math.min(...xx) - 18} ${pos(s)}H${Math.max(...xx) + 18}`}
            stroke="currentColor"
            strokeWidth="2"
          />
        ))}
        {positions.map(({ n, x, y, column, signX }) => (
          <g
            key={label(n)}
            data-head={n === preview ? "preview" : "note"}
            fill={n === preview ? "#b78378" : n.midi === playing ? "#a9352c" : "currentColor"}
          >
            {melodic &&
              ledgerSteps(n.step).map((s) => (
                <path key={s} d={`M${x - 15} ${pos(s)}h30`} stroke="currentColor" strokeWidth="2" />
              ))}
            {column >= 0 && (
              <text x={signX} y={y} textAnchor="end">
                {marks[n.alter + 2]}
              </text>
            )}
            <text x={x} y={y} textAnchor="middle">
              {"\uE0A2"}
            </text>
          </g>
        ))}
      </g>
      {preview && (
        <text className="th-cursor" x="518" y="28" textAnchor="end" aria-live="polite">
          {label(preview)}
        </text>
      )}
    </svg>
  );
}
