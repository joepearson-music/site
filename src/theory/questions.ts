import {
  Score,
  Pitch,
  chord,
  chordTypes,
  above,
  accidental,
  inKey,
  intervals,
  keyName,
  letters,
  nameOf,
  pitch,
  label,
} from "./pitch";

import { MODES } from "../backstage/components/circleModel";
import { SCALES } from "../backstage/components/fingerboardHarmony";
export type Drill = "note" | "keysig" | "interval" | "scale" | "chord";
export type Settings = {
  register: "both" | "treble" | "bass";
  notes: "natural" | "chromatic" | "keys";
  tonality: "major" | "minor" | "mixed";
  limit: number;
  intervals: "common" | "all";
  signatures: boolean;
  scaleGroup: "scales" | "modes";
  scaleSignatures: boolean;
  chordGroup: "all" | "triads" | "sevenths";
  inversions: boolean;
};
export const initial: Settings = {
  register: "both",
  notes: "chromatic",
  tonality: "major",
  limit: 7,
  intervals: "all",
  signatures: true,
  scaleGroup: "scales",
  scaleSignatures: false,
  chordGroup: "all",
  inversions: false,
};
export interface Question extends Score {
  answer: string;
  prompt: string;
  minor?: boolean;
  detail: string;
}
export const answerRows = [1, 0, -1].map((a) => letters.split("").map((l) => l + accidental(a)));
const choose = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
const number = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));

export const scales: Record<string, readonly number[]> = {
  Major: MODES.Ionian,
  "Natural minor": MODES.Aeolian,
  "Harmonic minor": SCALES["harmonic minor"].map(([semitones]) => semitones),
  "Melodic minor": SCALES["melodic minor"].map(([semitones]) => semitones),
};
export const scaleChoices = (options: Settings) => (options.scaleGroup === "modes" ? MODES : scales);
export function scaleNotes(root: Pitch, pattern: readonly number[]) {
  return [...pattern, 12].map((interval, i) => {
    const step = root.step + i;
    return pitch(step, root.midi + interval - pitch(step).midi);
  });
}

const chordLabels: Record<string, string> = {
  major: "Major triad",
  minor: "Minor triad",
  augmented: "Augmented triad",
  diminished: "Diminished triad",
  "dominant seventh": "Dominant 7th",
  "major seventh": "Major 7th",
  "minor seventh": "Minor 7th",
  "half-diminished seventh": "Half-diminished 7th",
  "fully diminished seventh": "Diminished 7th",
};
export function chordChoices(options: Settings) {
  return chordTypes
    .filter(
      (q) =>
        chordLabels[q.name] &&
        (options.chordGroup === "all" || q.tones.length === (options.chordGroup === "triads" ? 3 : 4)),
    )
    .map((type) => ({ type, answer: chordLabels[type.name] }));
}
export function invert(tones: Pitch[], inversion: number) {
  return [...tones.slice(inversion), ...tones.slice(0, inversion).map((n) => pitch(n.step + 7, n.alter))];
}

function makeScale(options: Settings, bass: boolean): Question {
  const choices: Record<string, readonly number[]> = scaleChoices(options);
  const answer = choose(Object.keys(choices));
  const mode = options.scaleGroup === "modes";
  const modeDegrees = ["Ionian", "Dorian", "Phrygian", "Lydian", "Mixolydian", "Aeolian", "Locrian"];
  // Choose the parent signature, then find the written tonic within the requested clef.
  const degree = mode ? modeDegrees.indexOf(answer) : answer === "Major" ? 0 : 5;
  const signature = number(-5, mode ? 5 : 4);
  const letterIndex = (letters.indexOf(keyName(signature)[0]) + degree) % 7;
  const root = inKey((bass ? 14 : 28) + letterIndex, signature);
  const notes = scaleNotes(root, choices[answer]);
  return {
    notes,
    melodic: true,
    fifths: options.scaleSignatures ? signature : 0,
    answer,
    prompt: mode ? "Which mode is this?" : "Which scale is this?",
    detail: nameOf(root) + " " + (mode ? answer : answer.toLowerCase()),
  };
}
function makeChord(options: Settings, bass: boolean): Question {
  const { type, answer } = choose(chordChoices(options));
  const fifths = options.signatures ? number(-4, 4) : 0;
  const inversion = options.inversions ? number(0, type.tones.length - 1) : 0;
  const start = bass ? 16 : 28;
  const end = bass ? 27 : 40;
  const rootStep = number(start, end - (inversion ? 5 : 2 * (type.tones.length - 1)));
  // Keep all tones on the same clef even when a low chord tone moves up an octave.
  const step = rootStep - inversion * 2;
  const optionsForRoot = [inKey(step, fifths), pitch(step), pitch(step, 1), pitch(step, -1)];
  const root =
    optionsForRoot.find((n) => chord(n, type).every((p) => Math.abs(p.alter) <= 1)) ?? pitch(step);
  const notes = invert(chord(root, type), inversion);
  const position = ["root position", "first inversion", "second inversion", "third inversion"][inversion];
  return {
    notes,
    fifths,
    answer,
    prompt: "Which chord is this?",
    detail: nameOf(root) + " " + type.name + (options.inversions ? " · " + position : ""),
  };
}

function makeQuestion(type: Drill, options: Settings): Question {
  if (type === "keysig") {
    const fifths = number(-options.limit, options.limit);
    const minor = options.tonality === "minor" || (options.tonality === "mixed" && Math.random() < 0.5);
    const answer = keyName(fifths, minor);
    const quality = minor ? "minor" : "major";
    const count = Math.abs(fifths);
    return {
      fifths,
      notes: [],
      answer,
      minor,
      prompt: "Which " + quality + " key is this?",
      detail:
        answer +
        " " +
        quality +
        " · " +
        (count
          ? count + (fifths > 0 ? " sharp" : " flat") + (count === 1 ? "" : "s")
          : "No sharps or flats"),
    };
  }
  const bass = options.register === "bass" || (options.register === "both" && Math.random() < 0.5);
  if (type === "scale") return makeScale(options, bass);
  if (type === "chord") return makeChord(options, bass);
  const start = bass ? 16 : 28;
  const end = bass ? 27 : 40;
  if (type === "note") {
    const step = number(start, end);
    const fifths = options.notes === "keys" ? number(-7, 7) : 0;
    const n = options.notes === "chromatic" ? pitch(step, choose([0, 0, -1, 1])) : inKey(step, fifths);
    return {
      fifths,
      notes: [n],
      answer: nameOf(n),
      prompt: "What note is this?",
      detail: label(n) + " · MIDI " + n.midi,
    };
  }
  const i = choose(intervals.filter((v) => options.intervals === "all" || !/^[Ad]/.test(v.code)));
  const fifths = options.signatures ? number(-4, 4) : 0;
  const lower = number(start, end - i.steps);
  // Pick a spelling for the lower tone that keeps both accidentals readable.
  const roots = [-1, 0, 1].map((a) => pitch(lower, a)).filter((n) => Math.abs(above(n, i).alter) <= 1);
  const base = roots.find((n) => n.alter === inKey(lower, fifths).alter) ?? choose(roots);
  const upper = above(base, i);
  return {
    fifths,
    notes: [base, upper],
    answer: i.code,
    prompt: "What interval is this?",
    detail: i.name + " · " + nameOf(base) + " to " + nameOf(upper),
  };
}

export function nextQuestion(type: Drill, options: Settings, previous?: Question) {
  let q = makeQuestion(type, options);
  for (let i = 0; i < 12 && q.answer === previous?.answer; i++) q = makeQuestion(type, options);
  return q;
}
export function keyAnswers(settings: Settings, q: Question) {
  const minor = q.minor ?? false;
  return Array.from({ length: 2 * settings.limit + 1 }, (_, i) => keyName(i - settings.limit, minor));
}

export function scoreDescription(q: Question) {
  const position = q.notes.map((n) => {
    const step = n.step >= 28 ? 38 - n.step : 26 - n.step;
    const change =
      n.alter === inKey(n.step, q.fifths).alter
        ? ""
        : n.alter > 0
          ? "sharp"
          : n.alter < 0
            ? "flat"
            : "natural";
    return (
      (n.step >= 28 ? "Treble" : "Bass") +
      ", " +
      Math.abs(step) +
      " half-spaces " +
      (step < 0 ? "above" : "below") +
      " the top line " +
      change
    );
  });
  return [
    "Grand staff",
    q.fifths === 0 ? "No key accidentals" : Math.abs(q.fifths) + (q.fifths > 0 ? " sharps" : " flats"),
    ...position,
  ].join(". ");
}
