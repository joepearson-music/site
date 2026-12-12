import React, { useCallback, useEffect, useRef, useState } from "react";
import { Cell, chordAt, edit, Edit, inView, pens, Progression, same, sizes } from "./chordBabelModel";
import BabelBoard, { ChordSymbol } from "./BabelBoard";
import "./ChordBabel.css";

const icons = {
  Draw: "M4 16 15.5 4.5a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4M4 16l4 4",
  Pan: "M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3M19 9l3 3-3 3",
  Center: "M12 1v5M12 18v5M1 12h5M18 12h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M11 12h2",
  undo: "M8 4 3 9l5 5M3 9h12a5.5 5.5 0 0 1 0 11h-4",
  redo: "M16 4l5 5-5 5M21 9H9a5.5 5.5 0 0 0 0 11h4",
  clear: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
  back: "M10 5l-7 7 7 7M3 12h18",
  check: "m5 12 5 5 9-10",
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={icons[name]} />
    </svg>
  );
}

export default function ChordBabel() {
  const [seed] = useState(() => Math.floor(Math.random() * 0x100000000));
  const [size, setSize] = useState(8);
  const [center, setCenter] = useState<Cell>({ x: 0, y: 0 });
  const [pan, setPan] = useState(false);
  const [active, setActive] = useState(0);
  const [lines, setLines] = useState<Progression[]>(() => pens.map(() => ({ points: [], past: [], future: [] })));
  const [hover, setHover] = useState<Cell | null>(null);
  const score = useRef<HTMLDivElement>(null);
  const current = lines[active];
  const tail = current.points[current.points.length - 1];
  const readout = hover || tail;
  const chord = readout && chordAt(seed, readout);

  const inspect = useCallback((cell: Cell | null) => {
    setHover(prev => prev && cell && same(prev, cell) ? prev : cell);
  }, []);
  const change = useCallback((action: Edit) => {
    setLines(prev => prev.map((line, i) => i === active ? edit(line, action) : line));
  }, [active]);
  const draw = useCallback((from: Cell, to: Cell) => {
    change({ type: "draw", from, to });
  }, [change]);

  useEffect(() => {
    // Follow the new end of the sequence without moving the grid or its tools.
    if (!score.current) return;
    if (!current.points.length) score.current.scrollTop = 0;
    else score.current.querySelector("ol li:last-child")?.scrollIntoView?.({ block: "nearest" });
  }, [current.points, active]);

  function zoom(next: number) {
    if (tail && inView(tail, center, size) && !inView(tail, center, next)) setCenter(tail);
    setSize(next);
    inspect(null);
  }

  function selectPen(i: number) {
    setActive(i);
    setPan(false);
    inspect(null);
  }

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Chord Progression of Babble | joepearson.music";
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => {
      meta.remove();
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    function move(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        change({ type: event.shiftKey ? "redo" : "undo" });
        return;
      }
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const steps: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
        PageUp: [0, -size], PageDown: [0, size],
      };
      const step = steps[event.key];
      if (!step) return;
      event.preventDefault();
      inspect(null);
      setCenter(({ x, y }) => ({ x: x + step[0], y: y + step[1] }));
    }
    window.addEventListener("keydown", move);
    return () => window.removeEventListener("keydown", move);
  }, [size, change, inspect]);

  const actions = [
    { type: "undo", label: "Undo", enabled: current.past.length },
    { type: "redo", label: "Redo", enabled: current.future.length },
    { type: "clear", label: "Clear " + pens[active].name.toLowerCase() + " progression", enabled: current.points.length },
  ] as const;
  const order = [active, ...pens.map((_, i) => i).filter(i => i !== active && lines[i].points.length)];

  return (
    <main className="chord-babel" aria-label="Chord Progression of Babble">
      <BabelBoard {...{ seed, center, size, active, lines, pan, setCenter, draw, inspect, hover }} />
      <aside className="babel-panel" aria-label="Chart controls and progressions">
        <div className="babel-tools">
          <h1>Chord Progression <em>of Babble</em></h1>
          <div className="babel-zoom-label">
            <h2>Zoom</h2>
            {size >= 16 && chord && <ChordSymbol chord={chord} />}
            <span>{size} × {size}</span>
          </div>
          <div className="babel-segments babel-zoom" role="group" aria-label="Chords on screen">
            {sizes.map(n => (
              <button key={n} type="button" aria-pressed={n === size} onClick={() => zoom(n)}
                title={n + " × " + n} aria-label={n * n + " chords"}>{n * n}</button>
            ))}
          </div>
          <div className="babel-mode">
            <div className="babel-segments" role="group" aria-label="Grid tool">
              {(["Draw", "Pan"] as const).map(tool => (
                <button key={tool} type="button" aria-pressed={pan === (tool === "Pan")}
                  onClick={() => setPan(tool === "Pan")}><Icon name={tool} />{tool}</button>
              ))}
            </div>
            <button className="babel-center" type="button" title="Return to the original center"
              onClick={() => { setCenter({ x: 0, y: 0 }); inspect(null); }}><Icon name="Center" />Center</button>
          </div>
          <div className="babel-heading">
            <h2>Progressions</h2>
            {actions.map(({ type, label, enabled }) => (
              <button key={type} type="button" title={label} aria-label={label} disabled={!enabled}
                onClick={() => change({ type })}><Icon name={type} /></button>
            ))}
          </div>
          <div className="babel-pens" role="group" aria-label="Progression colors">
            {pens.map(({ name, ink }, i) => (
              <button key={name} type="button" title={name + " progression"} aria-label={name + " progression"}
                style={{ color: ink }} aria-pressed={active === i} onClick={() => selectPen(i)}>
                <span>{active === i && <Icon name="check" />}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="babel-score" ref={score}>
          <div className="babel-progressions">
            {order.map(i => {
              const { name, ink } = pens[i];
              const { points } = lines[i];
              if (!points.length) return (
                <p className="babel-hint" key={name}>
                  {pan ? "Drag the grid in any direction. Choose Draw to connect chords."
                    : "Tap chords in order or drag from one to the next. Choose another color to start a new progression."}
                </p>
              );
              return (
                <section key={name} aria-label={name + " progression"} className="babel-line" style={{ "--ink": ink } as React.CSSProperties}>
                  <button type="button" className="babel-line-label" onClick={() => selectPen(i)}>
                    {name} <span>{points.length} {points.length === 1 ? "chord" : "chords"}</span>
                  </button>
                  <ol>
                    {points.map((cell, j) => {
                      const item = chordAt(seed, cell);
                      return (
                        <li key={j}>
                          <button type="button" title={"Center on " + item.label} aria-label={j + 1 + ". " + item.label}
                            onClick={() => { setCenter(cell); inspect(cell); }}>
                            <ChordSymbol chord={item} />
                          </button>
                          {j < points.length - 1 && <span aria-hidden="true">→</span>}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              );
            })}
          </div>
          <footer className="babel-footer">
            {chord && (
              <div className="babel-readout">
                <ChordSymbol chord={chord} />
                <span>{chord.label}</span>
              </div>
            )}
            <a href="/backstage"><Icon name="back" />Backstage</a>
          </footer>
        </div>
      </aside>
    </main>
  );
}
