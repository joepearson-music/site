import React from "react";
import {
  FingerboardNote, getFingerboardNotes, INSTRUMENTS, pitchClass, pitchName, spokenPitchName,
} from "./fingerboardModel";

// The octave column sits just inside the crop to keep its buttons fully visible.
const WIDTH = 1480;
const HEIGHT = 320;
const OPEN = 58;
const OCTAVE = WIDTH - 58;
const strings = getFingerboardNotes(INSTRUMENTS.violin);
export const openA = strings[2][0];

// The first octave spans half of the vibrating length, measured from the nut.
function stopX(step: number) {
  return OPEN + (OCTAVE - OPEN) * 2 * (1 - 2 ** (-step / 12));
}

function stringY(index: number, x: number) {
  const spacing = 31 + 8 * (x - OPEN) / (OCTAVE - OPEN);
  return (1.5 - index) * spacing;
}

const positions = strings.flat().map(note => {
  const x = stopX(note.semitone);
  const y = stringY(note.stringIndex, x);
  return {
    note,
    style: {
      gridColumn: note.semitone + 1,
      gridRow: 4 - note.stringIndex,
      left: `${x / WIDTH * 100}%`,
      top: `${(0.5 + y / HEIGHT) * 100}%`,
    },
  };
});

// Index by pitch class, so octaves, unisons and enharmonic spellings agree.
const colors = [
  "#ff6c64", "#ff9854", "#57c7ff", "#44d9c2", "#64d886", "#8d9aff",
  "#badb58", "#ffca4b", "#ffa8a1", "#ff71b4", "#edabf6", "#c190ff",
];

export function noteColor(note: FingerboardNote) {
  return colors[note.midi % 12];
}

export function stringName(note: FingerboardNote) {
  return strings[note.stringIndex][0].label;
}

const instrument = (
  <svg className="violin-instrument" viewBox={`0 ${-HEIGHT / 2} ${WIDTH} ${HEIGHT}`}
    preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="ebony" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#141311" />
        <stop offset=".3" stopColor="#302f2e" />
        <stop offset=".8" stopColor="#201f1e" />
        <stop offset="1" stopColor="#100f0e" />
      </linearGradient>
    </defs>
    <path d="M0 -63 L1480 -79 V79 L0 63Z" fill="url(#ebony)" />
    <path d={`M${OPEN} -63V63`} stroke="#b3aaa0" strokeWidth="4" />
    {strings.map(([open], index) => (
      <line key={open.id}
        x1={0} y1={stringY(index, 0)}
        x2={WIDTH} y2={stringY(index, WIDTH)}
        stroke="#eee8df" strokeOpacity=".78" strokeWidth={2.3 - index * 0.32}
      />
    ))}
  </svg>
);

interface Props {
  selected: FingerboardNote;
  sounding: ReadonlySet<string>;
  flats: boolean;
  highlight: boolean;
  onPlay: (note: FingerboardNote) => void;
}

export default function ViolinDiagram({ selected, sounding, flats, highlight, onPlay }: Props) {
  return (
    <div className="violin-stage" role="group" aria-label="Violin strings, open to one octave">
      <div className="violin-drawing">
        {instrument}
        <div className="violin-markers" aria-hidden="true">
          {strings[0].map(({ semitone }) => (
            <span key={semitone} style={{ left: `${stopX(semitone) / WIDTH * 100}%` }}>
              {semitone === 0 ? "Open" : semitone === 12 ? "Octave" : semitone}
            </span>
          ))}
        </div>
        {positions.map(({ note, style }) => {
          const isPlaying = sounding.has(note.id);
          const match = selected.midi % 12 === note.midi % 12;
          const name = pitchName(note.midi, flats);
          const spoken = spokenPitchName(note.midi, flats);
          return (
            <button
              key={note.id}
              type="button"
              className="violin-key"
              style={style}
              data-selected={selected.id === note.id}
              data-dim={highlight && !match && !isPlaying}
              aria-label={`${spoken}, ${stringName(note)} string`}
              aria-pressed={isPlaying}
              title={`${name} · ${stringName(note)} string · MIDI ${note.midi}`}
              onClick={() => onPlay(note)}
            >
              <span style={{ "--pitch": noteColor(note) } as React.CSSProperties}>
                {pitchClass(note.midi, flats)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
