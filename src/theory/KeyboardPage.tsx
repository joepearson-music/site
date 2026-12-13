import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { noteColor } from "../backstage/components/FingerboardDiagram";
import { midiToFrequency } from "../backstage/components/fingerboardModel";
import {
  changeKey,
  describe,
  fromMidi,
  keyLabel,
  label,
  playable,
  readScore,
  scoreUrl,
  signatures,
  spellMidiChord,
} from "./pitch";
import GrandStaff from "./GrandStaff";
import Piano from "./Piano";
import MidiInput from "./MidiInput";
import usePianoSound, { Tone } from "./usePianoSound";

export default function KeyboardPage() {
  const [params] = useSearchParams();
  const [score, setScore] = useState(() =>
    readScore(params.has("notes") ? params : new URLSearchParams("notes=")),
  );
  const { notes, fifths } = score;
  const sound = usePianoSound();
  const [tone, setTone] = useState<Tone>("piano");
  const [hold, setHold] = useState(false);
  const [sustain, setSustain] = useState(false);
  const down = useRef(new Map<string, number>());
  const pedals = useRef(new Set<string>());
  const ringing = useRef(new Set<number>());
  const [active, setActive] = useState(new Set<number>());
  const [pedalOn, setPedalOn] = useState(false);

  const lastVoicing = useRef<number[]>([]);
  function refresh(attack = false) {
    const current = new Set(ringing.current);
    setActive(current);
    setPedalOn(pedals.current.size > 0);
    // Note-off messages arrive separately even when a chord is released together.
    // Restore the most recent complete voicing when every note is up.
    if (attack || hold) lastVoicing.current = Array.from(current);
    const midis = (current.size ? Array.from(current) : lastVoicing.current.slice()).sort(
      (a, b) => a - b,
    );
    if (!midis.length) return;
    setScore({ fifths, notes: spellMidiChord(midis, fifths) ?? midis.map((m) => fromMidi(m, fifths)) });
  }
  function stop(midi: number) {
    ringing.current.delete(midi);
    sound.release(midi);
  }
  function clean() {
    const held = new Set(Array.from(down.current.values()));
    if (!pedals.current.size)
      ringing.current.forEach((m) => {
        if (!held.has(m)) stop(m);
      });
    refresh();
  }
  function press(midi: number, source = "keys", velocity = 96) {
    if (midi < 21 || midi > 108) return;
    const id = source + midi;
    if (hold && down.current.has(id)) {
      down.current.delete(id);
      clean();
      if (!ringing.current.size) setScore({ notes: [], fifths });
      return;
    }
    down.current.set(id, midi);
    sound.attack(midi, tone, velocity);
    ringing.current.add(midi);
    refresh(true);
  }
  function release(midi: number, source = "keys") {
    if (hold) return;
    if (down.current.delete(source + midi)) clean();
  }
  function pedal(on: boolean, id: string) {
    if (on) pedals.current.add(id);
    else if (!pedals.current.delete(id)) return;
    clean();
  }
  function reset(clear = true) {
    lastVoicing.current = [];
    down.current.clear();
    ringing.current.clear();
    pedals.current.clear();
    sound.silence();
    setSustain(false);
    setPedalOn(false);
    setActive(new Set());
    if (clear) setScore({ notes: [], fifths });
  }

  const panic = useRef(() => reset(false));
  useEffect(() => {
    panic.current = () => reset(false);
  });
  useEffect(() => {
    const blur = () => panic.current();
    window.addEventListener("blur", blur);
    return () => window.removeEventListener("blur", blur);
  }, []);

  const readable =
    notes.length <= 8 && notes.every(playable) && new Set(notes.map((n) => n.step)).size === notes.length;
  const display =
    notes.length === 1
      ? midiToFrequency(notes[0].midi).toFixed(2) + " Hz · " + describe(notes)
      : score.melodic
        ? "Scale"
        : describe(notes);
  return (
    <section className="th-keyboard">
      <div className="th-toolbar">
        <select
          aria-label="Key signature"
          className="th-key"
          value={fifths}
          onChange={(e) => setScore(changeKey(score, Number(e.target.value)))}
        >
          {signatures.map((f) => (
            <option value={f} key={f}>
              {keyLabel(f)}
            </option>
          ))}
        </select>
        <select
          aria-label="Keyboard tone"
          value={tone}
          onChange={(e) => {
            reset(false);
            setTone(e.target.value as Tone);
          }}
        >
          <option value="piano">Piano</option>
          <option value="sine">Sine wave</option>
        </select>
        <div className="th-segment">
          <button
            title="Tap again to release each note"
            aria-pressed={hold}
            onClick={() => {
              reset(false);
              setHold(!hold);
            }}
          >
            Hold
          </button>
          <button
            title="Let released notes ring"
            aria-pressed={sustain || pedalOn}
            onClick={() => {
              pedal(!sustain, "button");
              setSustain(!sustain);
            }}
          >
            Sustain
          </button>
        </div>
        <button className="th-text" onClick={() => reset()}>
          Clear
        </button>
        <MidiInput
          onEnable={sound.start}
          onInput={(_, m, v) => press(m, "midi", v)}
          onRelease={(m) => release(m, "midi")}
          onPedal={(on) => pedal(on, "midi")}
        />
      </div>
      <div className="th-keyboard-reading">
        <GrandStaff
          fifths={fifths}
          notes={readable ? notes : []}
          melodic={score.melodic}
          description={"Grand staff " + (readable ? notes.map(label).join(", ") : "")}
        />
        <div>
          <h2>{display || "Keyboard"}</h2>
          <div className="th-live-notes" aria-live="polite">
            {notes.map((n) => (
              <span key={n.step + "-" + n.midi} style={{ background: noteColor(n) }}>
                {label(n)}
              </span>
            ))}
          </div>
          {!notes.length && <p>Play a note or chord. Use Hold to build a voicing one key at a time.</p>}
          {!readable ? (
            <p>The staff fits up to eight notes from C2 to G6, one per written position.</p>
          ) : (
            <Link to={scoreUrl(score, "keyboard")}>
              Open in notation
              <span className="th-external" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
      <Piano
        full
        fifths={fifths}
        notes={notes}
        active={active}
        onDown={(m) => press(m)}
        onUp={(m) => release(m)}
        onPedal={(on) => pedal(on, "space")}
        onClear={() => reset()}
      />
      <p className="th-hint">88 keys · A0 to C8 · Space sustains · Esc clears</p>
      {sound.error && <p role="alert">{sound.error}</p>}
    </section>
  );
}
