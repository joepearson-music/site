import React from "react";
import {
  FingerboardNote, getFingerboardNotes, INSTRUMENTS, pitchClass, pitchName, spokenPitchName,
} from "./fingerboardModel";
import violin from "./violin.svg";

const WIDTH = 600;
const HEIGHT = 824;
const NUT = 101;
const OCTAVE = 656;
const BRIDGE = 756;

// Use equal-tempered stopping distances within the playable octave. The
// illustration compresses the unused length beyond it to show the bridge.
function noteY(step: number) {
  return step === 0 ? 63 : NUT + (OCTAVE - NUT) * 2 * (1 - 2 ** (-step / 12));
}

function stringX(index: number, y: number) {
  const spread = 45 + (70 - 45) * Math.max(0, y - NUT) / (BRIDGE - NUT);
  return WIDTH / 2 + (index - 1.5) * spread;
}

const strings = getFingerboardNotes(INSTRUMENTS.violin);
export const openA = strings[2][0];
const positions = strings.flat().map(note => {
  const y = noteY(note.semitone);
  const gap = note.semitone === 12 ? y - noteY(11) : noteY(note.semitone + 1) - y;
  return {
    note,
    style: {
      left: `${stringX(note.stringIndex, y) / WIDTH * 100}%`,
      top: `${y / HEIGHT * 100}%`,
      width: `${Math.min(54, stringX(2, y) - stringX(1, y)) / WIDTH * 100}%`,
      height: `${Math.min(50, gap) / HEIGHT * 100}%`,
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
  <>
    <img className="violin-wood" src={violin} alt="" draggable={false} />
    <svg className="violin-strings" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
      {strings.map(([open], index) => {
        const start = stringX(index, NUT);
        const end = stringX(index, BRIDGE);
        const gauge = [3.4, 2.8, 2.3, 1.8][index];
        const d = `M${start} 60 V${NUT} L${end} ${BRIDGE} L${end + (1.5 - index) * 6} ${HEIGHT}`;
        return (
          <g key={open.id} fill="none">
            <path d={d} stroke="#090706" strokeOpacity=".46" strokeWidth={gauge + 1.5} transform="translate(1.6 1)" />
            <path d={d} stroke="#a99885" strokeWidth={gauge} />
            <path d={d} stroke="#fff8e7" strokeWidth={gauge * 0.5} transform="translate(-.4 0)" />
          </g>
        );
      })}
      <g className="violin-markers">
        <path d="M132 63H185 M414 97H468 M422 278H468" />
        <text x="122" y="67" textAnchor="end">Open</text>
        <text x="478" y="101">Nut</text>
        <text x="478" y="282">Neck</text>
        <g className="violin-on-wood">
          <path d="M132 656H149 M449 760H468" />
          <text x="122" y="660" textAnchor="end">Octave</text>
          <text x="478" y="764">Bridge</text>
        </g>
      </g>
    </svg>
  </>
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
