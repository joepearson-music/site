import React, { useCallback, useEffect, useRef, useState } from "react";
import { noteColor } from "../backstage/components/FingerboardDiagram";
import { Pitch, fromMidi, label, nameOf } from "./pitch";

const shortcuts = "AWSEDFTGYHUJKOLP;";
const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(midi % 12);

export function pianoKeys(first: number, last: number) {
  let whites = 0;
  const keys = Array.from({ length: last - first + 1 }, (_, i) => {
    const midi = first + i;
    const black = isBlack(midi);
    const offset = whites;
    if (!black) whites++;
    return { midi, black, offset };
  });
  return { keys, whites };
}

type Props = {
  notes: Pitch[];
  fifths: number;
  active: Set<number>;
  renderStrings?: (keyText: (midi: number) => string) => React.ReactNode;
  onInput: (held: number[], down?: number) => void;
  onClear?: () => void;
};

export default function Piano({ notes, fifths, active, renderStrings, onInput, onClear }: Props) {
  const first = 36,
    last = 91;
  const keyboard = !renderStrings;
  const { keys, whites } = pianoKeys(first, last);
  const [octave, setOctave] = useState(4);
  const [labels, setLabels] = useState("notes");
  const [zoom, setZoom] = useState(false);
  const [scroll, setScroll] = useState({ max: 0, x: 0 });
  const roll = useRef<HTMLDivElement>(null);
  const sources = useRef(new Map<string, number>());
  const handlers = useRef({ onInput, onClear });
  useEffect(() => {
    handlers.current = { onInput, onClear };
  });
  // A held key may have several owners (touch, mouse and typing).
  const release = useCallback((id: string) => {
    const map = sources.current;
    const midi = map.get(id);
    if (midi === undefined) return;
    map.delete(id);
    const held = Array.from(new Set(Array.from(map.values())));
    if (!held.includes(midi)) handlers.current.onInput(held);
  }, []);
  const press = useCallback(
    (id: string, midi: number) => {
      const map = sources.current;
      if (map.get(id) === midi) return;
      release(id);
      if (midi < first || midi > last) return;
      const already = Array.from(map.values()).includes(midi);
      map.set(id, midi);
      if (!already) handlers.current.onInput(Array.from(new Set(Array.from(map.values()))), midi);
    },
    [first, last, release],
  );
  const base = (octave + 1) * 12;
  const octaveMin = 2,
    octaveMax = 6;
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || e.isComposing) return;
      if (e.target instanceof HTMLElement && e.target.closest("input,select,textarea,[contenteditable=true]"))
        return;
      const k = e.key.toUpperCase();
      const idx = k.length === 1 ? shortcuts.indexOf(k) : -1;
      if (k === "Z" || k === "X") {
        if (!e.repeat) setOctave((o) => Math.max(octaveMin, Math.min(octaveMax, o + (k === "Z" ? -1 : 1))));
      } else if (idx >= 0) {
        e.preventDefault();
        if (!e.repeat) press("key" + e.code, base + idx);
      } else if (e.key === "Escape") handlers.current.onClear?.();
    };
    const up = (e: KeyboardEvent) => {
      release("key" + e.code);
    };
    const reset = () => {
      Array.from(sources.current.keys()).forEach(release);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
      reset();
    };
  }, [base, octaveMin, octaveMax, press, release]);
  useEffect(() => {
    const el = roll.current;
    if (!el) return;
    const sync = () => setScroll({ x: el.scrollLeft, max: el.scrollWidth - el.clientWidth });
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    observer.observe(el.firstElementChild!);
    el.addEventListener("scroll", sync);
    sync();
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", sync);
    };
  }, [keyboard]);
  const center = useRef(notes[0]?.midi ?? 60);
  useEffect(() => {
    const el = roll.current;
    if (!el) return;
    const focus = el.querySelector<HTMLElement>(
      '[data-midi="' + (octave === 4 ? center.current : base) + '"]',
    );
    if (focus) el.scrollLeft = focus.offsetLeft - el.clientWidth * 0.4;
  }, [base, zoom, octave, keyboard]);
  const lastActive = Array.from(active).pop();
  useEffect(() => {
    if (lastActive === undefined || Array.from(sources.current.keys()).some((k) => k.startsWith("touch")))
      return;
    const el = roll.current;
    if (!el) return;
    const key = el.querySelector<HTMLElement>('[data-midi="' + lastActive + '"]');
    if (
      key &&
      (key.offsetLeft < el.scrollLeft || key.offsetLeft + key.offsetWidth > el.scrollLeft + el.clientWidth)
    )
      el.scrollLeft = key.offsetLeft - el.clientWidth / 2;
  }, [lastActive, keyboard]);
  const pointerKey = (e: React.PointerEvent) => {
    const key = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-midi]");
    const id = "touch" + e.pointerId;
    if (key && e.currentTarget.contains(key)) press(id, Number(key.dataset.midi));
    else release(id);
  };
  return (
    <div className="th-piano">
      {renderStrings ? (
        renderStrings((midi) => {
          const note = notes.find((n) => n.midi === midi) ?? fromMidi(midi, fifths);
          if (labels === "typing") return shortcuts[midi - base] ?? "";
          return labels === "c" ? label(note) : nameOf(note);
        })
      ) : (
        <>
          <div className="th-keys-window" ref={roll}>
            <div
              className="th-keys"
              role="group"
              aria-label="Piano keys"
              style={{ minWidth: whites * (zoom ? 40 : 20), height: zoom ? 215 : undefined }}
              onPointerDown={(e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                pointerKey(e);
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) pointerKey(e);
              }}
              onLostPointerCapture={(e) => release("touch" + e.pointerId)}
              onPointerUp={(e) => release("touch" + e.pointerId)}
              onPointerCancel={(e) => release("touch" + e.pointerId)}
            >
              {keys.map(({ midi, black, offset }) => {
                const selected = notes.find((n) => n.midi === midi);
                const note = selected ?? fromMidi(midi, fifths);
                const playing = active.has(midi);
                const shortcut = shortcuts[midi - base];
                const text =
                  labels === "typing"
                    ? shortcut
                    : labels === "notes"
                      ? midi % 12 === 0
                        ? label(note)
                        : nameOf(note)
                      : midi % 12 === 0
                        ? label(note)
                        : "";
                const left = black ? offset - 0.31 : offset;
                return (
                  <button
                    key={midi}
                    type="button"
                    data-midi={midi}
                    data-black={black}
                    data-selected={!!selected}
                    className="th-piano-key"
                    aria-label={label(note)}
                    aria-pressed={playing}
                    title={label(note) + " · MIDI " + midi + (shortcut ? " · " + shortcut : "")}
                    style={
                      {
                        left: (left / whites) * 100 + "%",
                        width: ((black ? 0.62 : 1) / whites) * 100 + "%",
                        "--tint": noteColor({ midi }),
                      } as React.CSSProperties
                    }
                    onKeyDown={(e) => {
                      if (e.key === " " || e.key === "Enter") {
                        e.preventDefault();
                        if (!e.repeat) press("key" + e.code, midi);
                      }
                    }}
                    onClick={(e) => {
                      if (e.detail === 0) {
                        press("assist", midi);
                        release("assist");
                      }
                    }}
                  >
                    {selected && <i />}
                    <span>{text}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {scroll.max > 0 && (
            <input
              aria-label="Scroll piano keys"
              type="range"
              min={0}
              max={scroll.max}
              value={Math.round(scroll.x)}
              onChange={(e) => {
                roll.current!.scrollLeft = Number(e.target.value);
              }}
            />
          )}
        </>
      )}
      <div className="th-key-options">
        <select
          aria-label="Key labels"
          value={labels}
          onChange={(e) => {
            setLabels(e.target.value);
            e.currentTarget.blur();
          }}
        >
          <option value="notes">Note names</option>
          <option value="c">Octaves</option>
          <option value="typing">Typing keys</option>
        </select>
        {keyboard && (
          <button aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
            Zoom
          </button>
        )}
        <span className="th-octaves">
          <button
            disabled={octave === octaveMin}
            aria-label="Lower typing octave"
            onClick={() => setOctave((o) => o - 1)}
          >
            −
          </button>
          <span>A = C{octave}</span>
          <button
            disabled={octave === octaveMax}
            aria-label="Raise typing octave"
            onClick={() => setOctave((o) => o + 1)}
          >
            +
          </button>
        </span>
        <small>Play with A W S E D F T G Y H U J K · Z/X shift octaves</small>
      </div>
    </div>
  );
}
