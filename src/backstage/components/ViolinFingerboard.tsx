import React, { useMemo } from "react";
import { getFingerboardNotes, INSTRUMENTS, InstrumentConfiguration } from "./fingerboardModel";
import { useFingerboardAudio } from "./useFingerboardAudio";
import "./ViolinFingerboard.css";

const GRID_HEIGHT = 854;
const NOTE_Y = (semitone: number) => 43 + semitone * 64;

/** Configuration-driven pitch grid; violin is the only exposed interface for now. */
const Fingerboard: React.FC<{ instrument?: InstrumentConfiguration }> = ({ instrument = INSTRUMENTS.violin }) => {
  const config = instrument;
  const gridWidth = Math.max(440, 104 + (config.openStrings.length - 1) * 112);
  const stringX = (index: number) => 52 + index * ((gridWidth - 104) / (config.openStrings.length - 1));
  const strings = useMemo(() => getFingerboardNotes(config), [config]);
  const { sounding, audioError, playNote } = useFingerboardAudio();

  return (
    <section className="fingerboard" aria-label={`Playable ${config.name.toLowerCase()} chromatic fingerboard`}>
      <p className="fingerboard-help">Select a note to hear its pitch. Notes can overlap.</p>
      <div className="fingerboard-matrix" style={{ maxWidth: gridWidth, aspectRatio: `${gridWidth} / ${GRID_HEIGHT}` }} role="group" aria-label={`${config.name} strings, open strings to one octave`}>
        <svg className="fingerboard-lines" viewBox={`0 0 ${gridWidth} ${GRID_HEIGHT}`} aria-hidden="true" focusable="false">
          {Array.from({ length: config.semitones + 1 }, (_, row) => (
            <line key={`row-${row}`} x1={stringX(0)} y1={NOTE_Y(row)} x2={stringX(config.openStrings.length - 1)} y2={NOTE_Y(row)} />
          ))}
          {config.openStrings.map((_, stringIndex) => (
            <line key={`string-${stringIndex}`} x1={stringX(stringIndex)} y1={NOTE_Y(0)} x2={stringX(stringIndex)} y2={NOTE_Y(config.semitones)} />
          ))}
        </svg>
        {strings.flat().map(note => (
          <button
            key={note.id}
            type="button"
            className={`fingerboard-note${sounding.has(note.id) ? " fingerboard-note--active" : ""}`}
            style={{
              left: `${(stringX(note.stringIndex) / gridWidth) * 100}%`,
              top: `${(NOTE_Y(note.semitone) / GRID_HEIGHT) * 100}%`,
            }}
            onClick={() => playNote(note.midi, note.id)}
            aria-label={note.accessibilityLabel}
            aria-pressed={sounding.has(note.id)}
            title={`${note.name} · MIDI ${note.midi}`}
          >
            {note.label}
          </button>
        ))}
      </div>
      {audioError && <p className="fingerboard-error" role="status">{audioError}</p>}
      <p className="fingerboard-caption">12 equal semitones · A4 = 440 Hz · Sine wave</p>
    </section>
  );
};

export default Fingerboard;
