import React, { memo, useEffect, useRef, useState } from "react";
import { Cell, chordAt, pens, Progression, same } from "./chordBabelModel";
import BabelPaths from "./BabelPaths";

export function ChordSymbol({ chord }: { chord: ReturnType<typeof chordAt> }) {
  const { root, quality } = chord;
  return (
    <span className="babel-symbol" aria-hidden="true">
      {root[0]}{root[1] && <span className="babel-accidental">{root[1]}</span>}
      <span className="babel-quality">{quality.symbol}</span>
      {quality.upper && <sup>{quality.upper}</sup>}
    </span>
  );
}

type Board = { seed: number; center: Cell; size: number };
type Props = Board & {
  active: number;
  lines: Progression[];
  pan: boolean;
  hover: Cell | null;
  setCenter: React.Dispatch<React.SetStateAction<Cell>>;
  draw: (from: Cell, to: Cell) => void;
  inspect: (cell: Cell | null) => void;
};

// Keep the large grid out of pointer-preview and progression updates.
const Cells = memo(function Cells({ seed, center, size, draw, inspect, pan }: Board & Pick<Props, "draw" | "inspect" | "pan">) {
  return (
    <>
      {Array.from({ length: size * size }, (_, slot) => {
        const cell = {
          x: center.x - size / 2 + slot % size,
          y: center.y - size / 2 + Math.floor(slot / size),
        };
        const chord = chordAt(seed, cell);
        const length = chord.root.length + chord.quality.symbol.length + (chord.quality.upper?.length ?? 0);
        return (
          <button data-compact={length <= 4 && !chord.quality.upper} key={slot} type="button" aria-label={chord.label} tabIndex={same(cell, center) ? 0 : -1}
            onFocus={() => inspect(cell)}
            onClick={event => {
              // Keyboard and assistive clicks have no pointer gesture.
              if (event.detail === 0) {
                if (pan) inspect(cell);
                else draw(cell, cell);
              }
            }}>
            <ChordSymbol chord={chord} />
          </button>
        );
      })}
    </>
  );
});

type Gesture = { id: number; pan: boolean; from: Cell; start: Cell; center: Cell };

export default function BabelBoard({ seed, center, size, active, lines, pan, hover, setCenter, draw, inspect }: Props) {
  const board = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const [preview, setPreview] = useState<{ from: Cell; to: Cell } | null>(null);

  useEffect(() => {
    const element = board.current;
    if (!element) return;
    // More wheel travel per cell at wider views, including diagonal trackpads.
    const step = 72 + 3 * size;
    let dx = 0, dy = 0, last = 0;
    function wheel(e: WheelEvent) {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      if (gesture.current) return;
      if (e.timeStamp - last > 200) dx = dy = 0;
      last = e.timeStamp;
      const factor = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? step * size : 1;
      const horizontal = e.shiftKey && e.deltaX === 0;
      dx += (horizontal ? e.deltaY : e.deltaX) * factor;
      dy += (horizontal ? 0 : e.deltaY) * factor;
      const x = Math.round(dx / step), y = Math.round(dy / step);
      if (!x && !y) return;
      dx -= x * step;
      dy -= y * step;
      inspect(null);
      setCenter(c => ({ x: c.x + x, y: c.y + y }));
    }
    element.addEventListener("wheel", wheel, { passive: false });
    return () => element.removeEventListener("wheel", wheel);
  }, [size, setCenter, inspect]);

  function cellUnder(e: React.PointerEvent<HTMLDivElement>) {
    const bounds = e.currentTarget.getBoundingClientRect();
    const x = Math.floor((e.clientX - bounds.left) * size / bounds.width);
    const y = Math.floor((e.clientY - bounds.top) * size / bounds.height);
    if (x < 0 || x >= size || y < 0 || y >= size) return null;
    return { x: center.x + x - size / 2, y: center.y + y - size / 2 };
  }

  function start(e: React.PointerEvent<HTMLDivElement>) {
    if (gesture.current || !e.isPrimary || (e.button !== 0 && e.button !== 1)) return;
    const from = cellUnder(e);
    if (!from) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const moving = pan || e.button === 1;
    gesture.current = { id: e.pointerId, pan: moving, from, center, start: { x: e.clientX, y: e.clientY } };
    inspect(from);
    if (!moving) setPreview({ from, to: from });
  }

  function move(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g) {
      inspect(cellUnder(e));
      return;
    }
    if (g.id !== e.pointerId) return;
    if (g.pan) {
      const step = Math.max(22, e.currentTarget.clientWidth / size);
      const x = g.center.x + Math.round((g.start.x - e.clientX) / step);
      const y = g.center.y + Math.round((g.start.y - e.clientY) / step);
      if (x !== center.x || y !== center.y) {
        setCenter({ x, y });
        inspect(null);
      }
    } else {
      const to = cellUnder(e);
      if (to && (!preview || !same(to, preview.to))) {
        setPreview({ from: g.from, to });
        inspect(to);
      }
    }
  }

  function cancel() {
    gesture.current = null;
    setPreview(null);
  }

  function finish(e: React.PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (g?.id !== e.pointerId) return;
    const to = cellUnder(e);
    if (!g.pan && to) draw(g.from, to);
    cancel();
  }

  return (
    <div ref={board} className="babel-chart" role="group" aria-label="Chord grid" data-dense={size >= 16}
      data-tool={pan ? "pan" : "draw"} style={{ "--size": size, "--ink": pens[active].ink } as React.CSSProperties}
      onPointerDown={start} onPointerMove={move} onPointerUp={finish}
      onPointerCancel={cancel} onLostPointerCapture={cancel} onPointerLeave={() => inspect(null)}>
      <Cells {...{ seed, size, center, draw, inspect, pan }} />
      <BabelPaths {...{ center, size, active, lines, preview, hover }} />
    </div>
  );
}
