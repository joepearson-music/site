import React from "react";
import {
  FingerboardNote, getFingerboardNotes, INSTRUMENTS, pitchClass, pitchName, spokenPitchName,
} from "./fingerboardModel";
import violin from "./violin.webp";

// Coordinates in the rotated photo. The crop ends at the bridge.
const WIDTH = 1480;
const HEIGHT = 560;
const OPEN = 418;
const OCTAVE = 1178;
const strings = getFingerboardNotes(INSTRUMENTS.violin);
export const openA = strings[2][0];

// Expand the playable octave over the fingerboard, keeping the relative
// spacing of the twelve equal-tempered stops. E is on top after rotation.
function stopX(step: number) {
  return OPEN + (OCTAVE - OPEN) * 2 * (1 - 2 ** (-step / 12));
}

function stringY(index: number, x: number) {
  const spacing = 44 + 5 * (x - OPEN) / (OCTAVE - OPEN);
  return (1.5 - index) * spacing;
}

// Match the four strings in the source image at both ends of the magnified area.
function stringPath(index: number) {
  const atNut = [19, 6, -8, -20][index];
  const atBody = [64, 24, -22, -61][index];
  const left = stringY(index, OPEN);
  const right = stringY(index, OCTAVE);
  return `M375 ${atNut} C394 ${atNut} 394 ${left} ${OPEN} ${left}
    L${OCTAVE} ${right} C1220 ${right} 1235 ${atBody} 1270 ${atBody}`;
}

const positions = strings.flat().map(note => {
  const x = stopX(note.semitone);
  const y = stringY(note.stringIndex, x);
  return {
    note,
    style: {
      gridColumn: note.semitone + 1,
      gridRow: 5 - note.stringIndex,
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
  <svg className="violin-instrument" viewBox={`0 ${-HEIGHT / 2} ${WIDTH} ${HEIGHT}`} aria-hidden="true">
    <image href={violin} x="-408" y="34" width="806" height="2048" transform="rotate(-90)" />
    {/* The wider playing surface keeps the four targets separate near the nut. */}
    <g className="violin-overlay">
      <path
        className="violin-surface"
        d="M375 -41 Q389 -91 418 -91 L1261 -105 Q1270 -105 1270 -96 V96 Q1270 105 1261 105 L418 91 Q389 91 375 41Z"
      />
      {strings.map(([open], index) => (
        <path
          key={open.id}
          d={stringPath(index)} fill="none" stroke="#e6e1db" strokeOpacity=".72"
          strokeWidth={3.3 - index * 0.38}
        />
      ))}
      <path d="M455 -92V92" stroke="#9b9389" strokeWidth="4" />
      <g className="violin-markers">
        <path d="M418 -104V-139 M455 104V139 M690 -109V-139" />
        <text x={OPEN} y="-153">Open</text>
        <text x="690" y="-153">Neck</text>
        <text x="455" y="163">Nut</text>
        <g className="violin-on-wood">
          <path d="M1178 -115V-139 M1460 91V106H1312V126" />
          <text x={OCTAVE} y="-153">Octave</text>
          <text x="1312" y="151">Bridge</text>
        </g>
      </g>
    </g>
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
