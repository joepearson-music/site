import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { chordAt } from "./chordBabelModel";
import "./ChordBabel.css";

const CELL_COUNT = 48;
const ROW_STEP = 80;
const CENTER = 2048 * ROW_STEP;

function columns() {
  return window.innerWidth > window.innerHeight ? 8 : 6;
}

export default function ChordBabel() {
  const [seed] = useState(() => Math.floor(Math.random() * 0x100000000));
  const [first, setFirst] = useState(0);
  const [marked, setMarked] = useState<number | null>(null);
  const viewport = useRef<HTMLElement>(null);
  const lastRow = useRef(0);

  useLayoutEffect(() => {
    if (viewport.current) viewport.current.scrollTop = CENTER;
  }, []);

  // Native scrolling supplies trackpad and touch inertia. Move in whole rows
  // and recycle the scroll range far from either end, keeping all 48 cells.
  function scroll(event: React.UIEvent<HTMLElement>) {
    const element = event.currentTarget;
    const offset = element.scrollTop - CENTER;
    const row = Math.round(offset / ROW_STEP);
    const shift = (row - lastRow.current) * columns();
    if (shift) setFirst(start => start + shift);
    lastRow.current = row;
    if (Math.abs(offset) > CENTER / 2) {
      lastRow.current = 0;
      element.scrollTop = CENTER + offset - row * ROW_STEP;
    }
  }

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Chord Progression of Babble | joepearson.music";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);

    function move(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const steps: Record<string, number> = {
        ArrowUp: -columns(), ArrowDown: columns(),
        PageUp: -CELL_COUNT, PageDown: CELL_COUNT,
      };
      const step = steps[event.key];
      if (!step) return;
      event.preventDefault();
      setFirst(start => start + step);
    }
    window.addEventListener("keydown", move);
    return () => {
      window.removeEventListener("keydown", move);
      meta.remove();
      document.title = previousTitle;
    };
  }, []);

  return (
    <main className="chord-babel" ref={viewport} onScroll={scroll}
      aria-label="Chord Progression of Babble">
      <div className="babel-chart">
        {Array.from({ length: CELL_COUNT }, (_, slot) => {
          const index = first + slot;
          const { root, quality, label } = chordAt(seed, index);
          return (
            <button key={slot} type="button" aria-label={label}
              aria-pressed={marked === index}
              onClick={() => setMarked(marked === index ? null : index)}>
              <span className="babel-symbol" aria-hidden="true">
                {root[0]}{root[1] && <span className="babel-accidental">{root[1]}</span>}
                <span className="babel-quality">{quality.symbol}</span>
                {quality.upper && <sup>{quality.upper}</sup>}
              </span>
            </button>
          );
        })}
      </div>
      <div aria-hidden="true" style={{ height: CENTER * 2 }} />
    </main>
  );
}
