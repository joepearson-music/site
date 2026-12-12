import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FINGERBOARDS, fingerboardPath, FingerboardNote, getFingerboardNotes, InstrumentConfiguration, midiToFrequency, pitchName,
} from "./fingerboardModel";
import { useFingerboardAudio } from "./useFingerboardAudio";
import FingerboardDiagram, { noteColor } from "./FingerboardDiagram";
import "./BackstageFingerboardPage.css";

/** Standalone instrument view. The Backstage feed retains its compact grid. */
export default function BackstageFingerboardPage({ instrument }: { instrument: InstrumentConfiguration }) {
  const strings = useMemo(() => getFingerboardNotes(instrument), [instrument]);
  // Select the open A in the instrument's own octave.
  const [selected, setSelected] = useState(() =>
    strings.find(([open]) => open.label === "A")?.[0] ?? strings[0][0]
  );
  const [flats, setFlats] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const { sounding, audioError, playNote } = useFingerboardAudio();

  useEffect(() => {
    const existing = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const meta = existing ?? document.createElement("meta");
    if (!existing) { meta.name = "robots"; document.head.appendChild(meta); }
    const previous = meta.content;
    meta.content = "noindex, nofollow";
    return () => {
      if (existing) meta.content = previous;
      else meta.remove();
    };
  }, []);

  function play(note: FingerboardNote) {
    setSelected(note);
    playNote(note.midi, note.id);
  }

  const name = pitchName(selected.midi, flats);
  const hz = Number(midiToFrequency(selected.midi).toFixed(2));
  const string = instrument.fretted ? pitchName(selected.midi - selected.semitone, flats) : selected.stringName;

  return (
    <div className={`violin-page${instrument.fretted ? " guitar-page" : ""}`}>
      <header className="violin-intro">
        <nav className="violin-links" aria-label="Fingerboards">
          <Link to="/backstage" className="violin-back">Backstage</Link>
          {FINGERBOARDS.filter(other => other.id !== instrument.id).map(other => (
            <Link key={other.id} to={fingerboardPath(other)} className="violin-back">{other.name}</Link>
          ))}
        </nav>
        <h1>{`${instrument.name} `}<em>{instrument.fretted ? "fretboard" : "fingerboard"}</em></h1>
        <p>Play a note to hear it. Matching colors show the same note across octaves.</p>
      </header>

      <div className="violin-readout">
        <div className="violin-pitch" role="status" aria-atomic="true">
          <strong style={{ backgroundColor: noteColor(selected) }}>{name}</strong>
          <div>
            <div className="violin-frequency">{hz} Hz</div>
            <div className="violin-position">
              {selected.semitone === 0 ? `Open ${string} string` :
                instrument.fretted ? `${string} string · Fret ${selected.semitone}` :
                `${string} string · ${selected.semitone} semitone${selected.semitone === 1 ? "" : "s"}`}
            </div>
          </div>
        </div>
        <button className="violin-replay" type="button" aria-label={`Play ${name} again`} onClick={() => play(selected)}>
          <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true">
            <path d="M6 4.7a1 1 0 0 1 1.5-.86l12 7.3a1 1 0 0 1 0 1.72l-12 7.3a1 1 0 0 1-1.5-.86Z" />
          </svg>
        </button>
        {audioError && <p className="violin-error" role="alert">{audioError}</p>}
      </div>

      <FingerboardDiagram
        name={instrument.name} strings={strings} selected={selected} sounding={sounding}
        flats={flats} highlight={highlight} fretted={instrument.fretted} onPlay={play}
      />

      <div className="violin-settings">
        <div className="violin-setting">
          <span>Accidentals</span>
          <div className="violin-spelling" role="group" aria-label="Accidentals">
            <button type="button" aria-pressed={!flats} onClick={() => setFlats(false)}><b aria-hidden="true">♯</b> Sharps</button>
            <button type="button" aria-pressed={flats} onClick={() => setFlats(true)}><b aria-hidden="true">♭</b> Flats</button>
          </div>
        </div>
        <button type="button" className="violin-setting violin-highlight" role="switch" aria-checked={highlight} onClick={() => setHighlight(!highlight)}>
          Highlight octaves <span aria-hidden="true" />
        </button>
        <p className="violin-tuning">
          <svg width="28" height="16" viewBox="0 0 28 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M1 8C5 8 4 1 8 1S11 15 16 15 20 1 24 1Q26 1 27 8" />
          </svg>
          Sine wave <span>·</span> A4 = 440 Hz
        </p>
      </div>
    </div>
  );
}
