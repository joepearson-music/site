import React, { useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { FINGERBOARDS, getFingerboardNotes } from "../backstage/components/fingerboardModel";
import FingerboardDiagram, { noteColor } from "../backstage/components/FingerboardDiagram";
import { useFingerboardAudio } from "../backstage/components/useFingerboardAudio";
import CircleWheel from "../backstage/components/CircleWheel";
import { circleRoot } from "../backstage/components/circleModel";
import "../backstage/components/BackstageFingerboardPage.css";
import GrandStaff from "./GrandStaff";
import Piano from "./Piano";
import { useScalePlayer } from "./useScalePlayer";
import { intervalSymbol } from "./harmony";
import MidiInput from "./MidiInput";
import {
  Pitch,
  above,
  changeKey,
  chord,
  chordTypes,
  describe,
  fifthForWedge,
  fromMidi,
  intervals,
  keyLabel,
  keyName,
  keyScale,
  label,
  nameOf,
  place,
  playable,
  reading,
  readScore,
  signatures,
  spellMidiChord,
} from "./pitch";

export default function Editor({ standalone = false }: { standalone?: boolean }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [score, setScore] = useState(() => readScore(params));
  const { notes, fifths } = score;
  const [stack, setStack] = useState(!score.melodic && notes.length > 1);
  const [keyboard, setKeyboard] = useState(!FINGERBOARDS.some((i) => i.id === params.get("instrument")));
  const [alter, setAlter] = useState<number | null>(null);
  const [instrument, setInstrument] = useState(
    FINGERBOARDS.find((n) => n.id === params.get("instrument")) ?? FINGERBOARDS[3],
  );
  const [notice, setNotice] = useState("");
  const { sounding, playNote, releaseNote, audioError, stopNotes } = useFingerboardAudio();
  const sources = useRef<{ piano: number[]; midi: number[] }>({ piano: [], midi: [] });
  const [held, setHeld] = useState<number[]>([]);
  // A preview (Play, staff, string, scale) follows the scheduled sine voices.
  // Hardware and typing follow note-off directly, even if audio is blocked.
  const preview = Array.from(sounding)
    .filter((id) => !id.startsWith("key"))
    .map(Number);
  const live = Array.from(new Set([...held, ...preview]));
  const analysis = reading(live, fifths, held.length ? undefined : notes);
  const { playing, toggle } = useScalePlayer(notes, playNote, stopNotes);
  const strings = getFingerboardNotes(instrument);
  const board = strings.flat();
  const [base] = notes;
  const matches = board.filter((f) => notes.some((n) => n.midi === f.midi));
  const missing = notes.filter((n) => !matches.some((f) => f.midi === n.midi));
  const labels = new Map(
    board.map((f) => {
      const n = notes.find((n) => n.midi === f.midi) ?? fromMidi(f.midi, fifths);
      return [f.midi, { name: nameOf(n), label: label(n) }];
    }),
  );
  const overlay = new Map(matches.map((f) => [f.id, labels.get(f.midi)!.name]));
  const active = board.filter((f) => live.includes(f.midi));
  const scale = keyScale(fifths);
  const key = keyName(fifths);
  function setKey(value: number) {
    setScore(changeKey(score, value));
    setAlter(null);
    setNotice("");
  }
  function write(next: Pitch[]) {
    setNotice("");
    setScore({ notes: next, fifths });
  }
  function play(all: Pitch[]) {
    Array.from(new Set(all.map((n) => n.midi))).forEach((midi) => playNote(midi, String(midi)));
  }
  function enter(n: Pitch, audition = true) {
    const next = place(notes, n, stack);
    if (next === notes) {
      setNotice("This staff holds up to eight notes.");
      return;
    }
    if (audition && next.includes(n)) play([n]);
    write(next);
  }
  function input(source: "midi" | "piano", keys: number[], down?: number) {
    const ports = sources.current;
    const before = new Set([...ports.midi, ...ports.piano]);
    ports[source] = keys;
    const combined = Array.from(new Set([...ports.midi, ...ports.piano]));
    before.forEach((m) => {
      if (!combined.includes(m)) releaseNote(m);
    });
    setHeld(combined);
    if (down === undefined) return;
    playNote(down, "key" + down, null);
    if (source === "piano" && stack) {
      enterString(down, false, combined);
      return;
    }
    const next = spellMidiChord(combined, fifths);
    if (next) write(next);
    else {
      write([]);
      setNotice("The circle follows all keys. The staff fits up to eight notes from C2 to G6.");
    }
  }
  function enterString(midi: number, audition = true, pressed = [midi]) {
    const current = notes.find((n) => n.midi === midi);
    const n = current ?? fromMidi(midi, fifths);
    // A tap toggles an individual pitch. A chord must keep every held
    // key, including a note already on the staff when playing started.
    if (stack && (!current || pressed.length > 1)) {
      const resolved = spellMidiChord([...notes.map((p) => p.midi), ...pressed], fifths);
      if (!resolved) {
        setNotice("This staff holds up to eight notes.");
        return;
      }
      if (audition) play([n]);
      write(resolved);
      return;
    }
    enter(n, audition);
  }
  function build(next: Pitch[]) {
    if (next.every(playable)) {
      write(next);
      setStack(true);
      play(next);
    }
  }
  return (
    <section className="th-editor">
      {!standalone && (
        <>
          <div
            className="th-toolbar"
            onChange={(e) => {
              if (e.target instanceof HTMLSelectElement) e.target.blur();
            }}
          >
            <select
              className="th-key"
              aria-label="Key signature"
              value={fifths}
              onChange={(e) => setKey(Number(e.target.value))}
            >
              {signatures.map((f) => (
                <option value={f} key={f}>
                  {keyLabel(f)}
                  {f ? "  (" + Math.abs(f) + (f > 0 ? "♯" : "♭") + ")" : ""}
                </option>
              ))}
            </select>
            <Link to="/theory/notation">Notation</Link>
            <div className="th-segment" role="group" aria-label="Note entry">
              <button aria-pressed={!stack} onClick={() => setStack(false)}>
                Single
              </button>
              <button aria-pressed={stack} onClick={() => setStack(true)}>
                Stack
              </button>
            </div>
            <div className="th-segment th-acc" role="group" aria-label="Accidental">
              {[null, -1, 0, 1].map((v, i) => (
                <button
                  key={i}
                  aria-label={["Follow key signature", "Flat", "Natural", "Sharp"][i]}
                  title={["Follow key signature", "Flat", "Natural", "Sharp"][i]}
                  aria-pressed={alter === v}
                  onClick={() => setAlter(v)}
                >
                  {["In key", "♭", "♮", "♯"][i]}
                </button>
              ))}
            </div>
            <MidiInput onInput={(keys, down) => input("midi", keys, down)} />
            <Link to="/circle">Circle</Link>
          </div>
          <div className="th-workbench">
            <div className="th-manuscript">
              <GrandStaff {...score} alter={alter} onPlace={enter} playing={playing} />
              <div className="th-reading">
                <button
                  className="th-play"
                  disabled={!base}
                  onClick={score.melodic ? toggle : () => play(notes)}
                >
                  {playing === undefined ? (
                    <>
                      <span className="th-triangle" aria-hidden="true" /> Play
                    </>
                  ) : (
                    "Stop"
                  )}
                </button>
                <div className="th-pitches" aria-live="polite">
                  {notes.map((n) => (
                    <button
                      key={label(n)}
                      className="th-pitch"
                      onClick={() =>
                        score.melodic
                          ? setScore({ ...score, notes: notes.filter((p) => p !== n) })
                          : write(notes.filter((p) => p !== n))
                      }
                      aria-label={"Remove " + label(n)}
                      title={"Remove " + label(n) + " · MIDI " + n.midi}
                    >
                      <i style={{ background: noteColor({ midi: n.midi }) }} />
                      {label(n)} <span>×</span>
                    </button>
                  ))}
                  <span>{score.melodic ? "Scale" : describe(notes, fifths)}</span>
                </div>
                <button className="th-text" disabled={!base} onClick={() => write([])}>
                  Clear
                </button>
              </div>
              <div className="th-build">
                <select
                  value=""
                  disabled={!base}
                  aria-label="Build an interval above the lowest note"
                  onChange={(e) => build([base, above(base, intervals[Number(e.target.value)])])}
                >
                  <option value="" disabled>
                    Build interval
                  </option>
                  {intervals.map((i, index) => (
                    <option key={i.code} disabled={!!base && !playable(above(base, i))} value={index}>
                      {i.name} ({intervalSymbol(i.code)})
                    </option>
                  ))}
                </select>
                <select
                  value=""
                  disabled={!base}
                  aria-label="Build a chord above the lowest note"
                  onChange={(e) => build(chord(base, chordTypes[Number(e.target.value)]))}
                >
                  <option value="" disabled>
                    Build chord
                  </option>
                  {chordTypes.map((q, index) => (
                    <option key={q.name} disabled={!!base && !chord(base, q).every(playable)} value={index}>
                      {q.name}
                    </option>
                  ))}
                </select>
                <small>{base ? "From " + label(base) : "Place a note first"}</small>
              </div>
              <p className="th-hint" role="status">
                {notice ||
                  audioError ||
                  (score.melodic
                    ? "Play the scale or place a note to start a new voicing."
                    : stack
                      ? "Tap the staff or instrument to add or remove a pitch."
                      : "Tap the staff or instrument to place a note. Choose Stack to add more.")}
              </p>
            </div>
            <aside className="th-wheel">
              <CircleWheel
                compact
                title={keyLabel(fifths)}
                root={key}
                caption={key + " / " + keyName(fifths, true) + "m"}
                notes={Array.from(analysis.names.keys(), (pc) => ({ pc }))}
                symbol={analysis.symbol}
                labelFor={(p) =>
                  analysis.names.get(p) ?? scale.find((n) => n.pc === p)?.name ?? circleRoot(p)
                }
                actionLabel={(p) => "Set key to " + keyName(fifthForWedge(p, fifths)) + " major"}
                selectPitch={(p) => setKey(fifthForWedge(p, fifths))}
              />
              <p>Select a note to change the key.</p>
            </aside>
          </div>
        </>
      )}
      <div className="th-instrument">
        {!standalone && (
          <Link to={keyboard ? "/theory/instruments" : "/theory/instruments?instrument=" + instrument.id}>
            Instruments
          </Link>
        )}
        <div className="th-instrument-bar">
          <div role="group" aria-label="Instrument" className="th-instruments">
            <button aria-pressed={keyboard} onClick={() => setKeyboard(true)}>
              Keyboard
            </button>
            {[FINGERBOARDS[3], ...FINGERBOARDS.slice(0, 3)].map((i) => (
              <button
                key={i.id}
                aria-pressed={!keyboard && i.id === instrument.id}
                onClick={() => {
                  if (standalone) return navigate("/theory/instruments?instrument=" + i.id);
                  setKeyboard(false);
                  setInstrument(i);
                }}
              >
                {i.name}
              </button>
            ))}
          </div>
        </div>
        {standalone && (
          <p aria-live="polite">
            {notes.map(label).join(" · ")} {describe(notes, fifths)}
          </p>
        )}
        <Piano
          notes={notes}
          fifths={fifths}
          active={new Set(live)}
          onInput={(keys, down) => input("piano", keys, down)}
          onClear={() => write([])}
          renderStrings={
            keyboard
              ? undefined
              : (keyText) => (
                  <>
                    <div className={"violin-page th-board" + (instrument.fretted ? " guitar-page" : "")}>
                      <FingerboardDiagram
                        name={instrument.name}
                        strings={strings}
                        selected={matches[0] ?? board[0]}
                        sounding={new Set(active.map((f) => f.id))}
                        flats={fifths < 0}
                        highlight={false}
                        fretted={instrument.fretted}
                        overlay={overlay}
                        spellings={labels}
                        markerText={keyText}
                        onPlay={(f) => enterString(f.midi)}
                      />
                    </div>
                    <p className="th-hint" role="status">
                      {missing.length > 0
                        ? "Outside the displayed range: " + missing.map(label).join(", ") + ". "
                        : ""}
                      Concert pitch · All matching positions are shown.
                    </p>
                  </>
                )
          }
        />
      </div>
    </section>
  );
}
