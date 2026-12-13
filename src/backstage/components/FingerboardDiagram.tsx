import React from "react";
import { FingerboardNote, pitchClass, pitchName, spokenPitchName } from "./fingerboardModel";

// The octave column sits just inside the crop to keep its buttons fully visible.
const WIDTH = 1480;
const HEIGHT = 320;
const OPEN = 58;
const OCTAVE = WIDTH - 58;

// The first octave spans half of the vibrating length, measured from the nut.
function stopX(step: number, maxStep = 12) {
  return OPEN + (OCTAVE - OPEN) * (1 - 2 ** (-step / 12)) / (1 - 2 ** (-maxStep / 12));
}

function stringY(index: number, x: number) {
  const spacing = 31 + 8 * (x - OPEN) / (OCTAVE - OPEN);
  return (1.5 - index) * spacing;
}

// Guitar frets use equal-tempered physical spacing; notes sit between fret wires.
const GUITAR_NUT = 108;
const GUITAR_END = WIDTH - 30;
function fretX(fret: number, maxStep = 12) {
  return GUITAR_NUT + (GUITAR_END - GUITAR_NUT) * (1 - 2 ** (-fret / 12)) / (1 - 2 ** (-maxStep / 12));
}
function guitarNoteX(fret: number, maxStep = 12) {
  return fret === 0 ? 54 : (fretX(fret - 1, maxStep) + fretX(fret, maxStep)) / 2;
}
function guitarStringY(index: number) {
  return (2.5 - index) * 38;
}
function notePosition(note: FingerboardNote, stringCount: number, fretted: boolean, maxStep: number) {
  const x = fretted ? guitarNoteX(note.semitone, maxStep) : stopX(note.semitone, maxStep);
  const y = fretted ? guitarStringY(note.stringIndex) : stringY(note.stringIndex, x);
  return {
    gridColumn: note.semitone + 1,
    gridRow: stringCount - note.stringIndex,
    left: `${x / WIDTH * 100}%`,
    top: `${(0.5 + y / HEIGHT) * 100}%`,
  };
}

// Index by pitch class, so octaves, unisons and enharmonic spellings agree.
const colors = [
  "#ff6c64", "#ff9854", "#57c7ff", "#44d9c2", "#64d886", "#8d9aff",
  "#badb58", "#ffca4b", "#ffa8a1", "#ff71b4", "#edabf6", "#c190ff",
];

export function noteColor(note: Pick<FingerboardNote, "midi">) {
  return colors[note.midi % 12];
}

const fingerboard = (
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
    {[0, 1, 2, 3].map(index => (
      <line key={index}
        x1={0} y1={stringY(index, 0)}
        x2={WIDTH} y2={stringY(index, WIDTH)}
        stroke="#eee8df" strokeOpacity=".78" strokeWidth={2.3 - index * 0.32}
      />
    ))}
  </svg>
);

const guitarFretboard = (maxStep: number) => (
  <svg className="violin-instrument" viewBox={`0 ${-HEIGHT / 2} ${WIDTH} ${HEIGHT}`}
    preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="guitar-wood" x1="0" x2="0" y1="0" y2="1">
        <stop stopColor="#36231d" />
        <stop offset=".3" stopColor="#634235" />
        <stop offset=".8" stopColor="#4c3027" />
        <stop offset="1" stopColor="#2a1c18" />
      </linearGradient>
    </defs>
    <rect x="0" y="-114" width={WIDTH} height="228" fill="url(#guitar-wood)" />
    {Array.from({ length: maxStep + 1 }, (_, fret) => (
      <line key={fret} x1={fretX(fret, maxStep)} x2={fretX(fret, maxStep)}
        y1={-114} y2={114} stroke={fret === 0 ? "#e1d7c7" : "#b6aea6"}
        strokeWidth={fret === 0 ? 5 : 3} />
    ))}
    {[3, 5, 7, 9, 12, 15, 17].filter(fret => fret <= maxStep).map(fret => (
      <g key={fret} fill="#ded5c5" opacity=".85">
        {fret === 12 ? <>
          <circle cx={guitarNoteX(fret, maxStep)} cy={-38} r="5" />
          <circle cx={guitarNoteX(fret, maxStep)} cy={38} r="5" />
        </> : <circle cx={guitarNoteX(fret, maxStep)} cy="0" r="5" />}
      </g>
    ))}
    {Array.from({ length: 6 }, (_, index) => (
      <line key={index} x1="0" x2={WIDTH} y1={guitarStringY(index)} y2={guitarStringY(index)}
        stroke="#eee8df" strokeOpacity=".83" strokeWidth={2.8 - index * .36} />
    ))}
  </svg>
);

interface Props {
  name: string;
  strings: FingerboardNote[][];
  selected: FingerboardNote;
  sounding: ReadonlySet<string>;
  flats: boolean;
  highlight: boolean;
  fretted?: boolean;
  overlay?: ReadonlyMap<string,string>;
  root?: string;
  markerText?: (midi:number)=>string;
  spellings?: ReadonlyMap<number, { name: string; label: string }>;
  onPlay: (note: FingerboardNote) => void;
}

export default function FingerboardDiagram({ name, strings, selected, sounding, flats, highlight, fretted = false, overlay, root, spellings, markerText, onPlay }: Props) {
  const maxStep = strings[0].length - 1;
  return (
    <div className="violin-stage" role="group" aria-label={`${name} strings, ${maxStep === 12 ? "open to one octave" : `open to ${maxStep} semitones`}`}>
      <div className={`violin-drawing${maxStep > 12 ? " extended-drawing" : ""}`} style={{ "--columns": maxStep+1 } as React.CSSProperties}>
        {fretted ? guitarFretboard(maxStep) : fingerboard}
        <div className="violin-markers" aria-hidden="true">
          {strings[0].map(({ semitone }) => (
            <span key={semitone} style={{ left: `${(fretted ? guitarNoteX(semitone, maxStep) : stopX(semitone, maxStep)) / WIDTH * 100}%` }}>
              {semitone === 0 ? "Open" : semitone === 12 ? (fretted ? "12" : "Octave") : semitone}
            </span>
          ))}
        </div>
        {strings.flat().map(note => {
          const isPlaying = sounding.has(note.id);
          const match = selected.midi % 12 === note.midi % 12;
          const degree = overlay?.get(note.id);
          const spelling = spellings?.get(note.midi);
          const pitch = spelling?.label ?? pitchName(note.midi, flats);
          const spoken = spelling?.label ?? spokenPitchName(note.midi, flats);
          const stringLabel = fretted ? pitchName(note.midi - note.semitone, flats) : note.stringName;
          return (
            <button
              key={note.id}
              type="button"
              className="violin-key"
              style={notePosition(note, strings.length, fretted, maxStep)}
              data-selected={selected.id === note.id && (!overlay || !!degree)}
              data-root={!!degree && degree === root}
              data-overlay={!!degree}
              data-open={note.semitone === 0}
              data-dim={!!(overlay ? !degree : highlight && !match) && !isPlaying}
              aria-label={`${spoken}, ${stringLabel} string`}
              aria-pressed={isPlaying}
              title={`${pitch} · ${stringLabel} string · MIDI ${note.midi}${degree ? ` · ${degree}` : ""}`}
              onClick={() => onPlay(note)}
            >
              <span style={{ "--pitch": noteColor(note) } as React.CSSProperties}>
                {markerText?.(note.midi) ?? degree ?? spelling?.name ?? pitchClass(note.midi, flats)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
