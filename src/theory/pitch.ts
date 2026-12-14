import { analyze, intervalSymbol } from "./harmony";
import { mod, pc, modeNotes, circleRoot } from "../backstage/components/circleModel";
import { qualities } from "../backstage/components/chordBabelModel";

// One sounding instant. MIDI determines frequency. Written steps run C0, D0, ...,
// independent of accidentals, so the same MIDI number can have different spellings.
export type Pitch = Readonly<{ step: number; alter: number; midi: number; tpc: number }>;
export interface Score {
  fifths: number;
  notes: Pitch[];
  melodic?: boolean;
}
export const letters = "CDEFGAB";
export const low = 14; // C2
export const high = 46; // G6
const fifthOrder = "FCGDAEB";
const naturals = [0, 2, 4, 5, 7, 9, 11];
const octave = (step: number) => Math.floor(step / 7);
export const letter = (step: number) => letters[step % 7];
const naturalMidi = (step: number) => 12 * (octave(step) + 1) + naturals[step % 7];

// MuseScore's tonal pitch class convention (engraving/dom/pitchspelling.cpp):
// C natural = 14. Each fifth adds one, each sharp adds seven.
// The arithmetic here is independent of the desktop application's lookup tables.
export function pitch(step: number, alter = 0): Pitch {
  const tpc = 13 + fifthOrder.indexOf(letter(step)) + 7 * alter;
  return { step, alter, midi: naturalMidi(step) + alter, tpc };
}
export function accidental(alter: number) {
  return (alter < 0 ? "♭" : "♯").repeat(Math.abs(alter));
}
export function nameOf(n: Pitch) {
  return letter(n.step) + accidental(n.alter);
}
export function label(n: Pitch) {
  return nameOf(n) + octave(n.step);
}
export function playable(n: Pitch) {
  return (
    Number.isInteger(n.step) &&
    // At the range edges a valid key may sit one staff step outside
    // the natural notes, e.g. C2 as the B♯1 bass of a C♯ chord.
    ((n.step >= low && n.step <= high) ||
      (n.midi >= naturalMidi(low) && n.midi <= naturalMidi(high))) &&
    Number.isInteger(n.alter) &&
    Math.abs(n.alter) <= 2
  );
}
export const signatures = Array.from({ length: 15 }, (_, i) => i - 7);
export function inKey(step: number, fifths: number) {
  const place = fifthOrder.indexOf(letter(step));
  return pitch(step, Math.floor((fifths + 6 - place) / 7));
}
export function keyName(fifths: number, minor = false) {
  const tonic = (fifths + 7) * 4 + (minor ? 5 : 0);
  return nameOf(inKey((tonic % 7) + 28, fifths));
}
export function keyLabel(fifths: number) {
  return keyName(fifths) + " major · " + keyName(fifths, true) + " minor";
}
export function keyForName(tonic: string, minor = false) {
  return (
    signatures.find((f) => keyName(f, minor) === tonic) ??
    signatures.find((f) => pc(keyName(f, minor)) === pc(tonic)) ??
    0
  );
}
export function keyScale(fifths: number) {
  return modeNotes(keyName(fifths), "Ionian");
}
export function fifthForWedge(pitchClass: number, current: number) {
  if (pc(keyName(current)) === pitchClass) return current;
  return keyForName(circleRoot(pitchClass));
}

// Resolve octaves from the written natural, including B sharp and C flat.
export function written(midi: number, name: string) {
  const index = letters.indexOf(name[0]);
  const alter = (name.includes("♭") ? -1 : 1) * (name.length - 1);
  const oct = Math.floor((midi - alter) / 12) - 1;
  return pitch(oct * 7 + index, alter);
}

export function fromMidi(midi: number, fifths: number) {
  const scaleTone = keyScale(fifths).find((n) => n.pc === mod(midi));
  if (scaleTone) {
    const diatonic = written(midi, scaleTone.name);
    if (playable(diatonic)) return diatonic;
  }
  // Prefer simple chromatic spellings on this side of the circle.
  const natural = naturals.indexOf(mod(midi));
  if (natural >= 0) return pitch((Math.floor(midi / 12) - 1) * 7 + natural);
  const left = fifths < 0;
  const endStep = Math.floor(midi / 12) * 7;
  for (let step = endStep - 8; step <= endStep; step++) {
    const diff = midi - naturalMidi(step);
    if (diff === (left ? -1 : 1)) return pitch(step, diff);
  }
  throw new RangeError("MIDI pitch outside the grand staff");
}

export function sortNotes(notes: Pitch[]) {
  return notes.slice().sort((a, b) => a.midi - b.midi || a.step - b.step);
}
export function changeKey(score: Score, fifths: number): Score {
  if (score.fifths === fifths) return score;
  if (!score.melodic) {
    const spelled = spellMidiChord(
      score.notes.map((n) => n.midi),
      fifths,
    );
    if (spelled && spelled.length === score.notes.length) return { notes: spelled, fifths };
  }
  const notes = score.notes.map((n) => {
    const next = fromMidi(n.midi, fifths);
    return playable(next) ? next : n;
  });
  // Keep manually written unisons and split accidentals distinct.
  if (new Set(notes.map((n) => n.step)).size !== notes.length) return { ...score, fifths };
  return { ...score, notes, fifths };
}

// A manual accidental replaces the note on that line. For an imported
// split accidental, toggling a note removes just the selected pitch.
export function place(notes: Pitch[], n: Pitch, stack: boolean) {
  if (!stack) return [n];
  const exact = notes.find((p) => p.step === n.step && p.alter === n.alter);
  if (exact) return notes.filter((p) => p !== exact);
  const other = notes.filter((p) => p.step !== n.step);
  if (other.length >= 8) return notes;
  return sortNotes([...other, n]);
}

export interface Interval {
  code: string;
  name: string;
  steps: number;
  semitones: number;
}
const degreeNames = ["unison", "second", "third", "fourth", "fifth", "sixth", "seventh", "octave"];
export const intervalRows = ["A", "M", "m", "d"].map((row) =>
  [2, 3, 4, 5, 6, 7, 8].map((number) => {
    const perfect = [4, 5, 8].includes(number);
    if (row === "m" && perfect) return null;
    const quality = perfect && row === "M" ? "P" : row;
    const long: Record<string, string> = {
      A: "Augmented",
      M: "Major",
      P: "Perfect",
      m: "Minor",
      d: "Diminished",
    };
    const diff = quality === "A" ? 1 : quality === "d" ? (perfect ? -1 : -2) : quality === "m" ? -1 : 0;
    const steps = number - 1;
    return {
      code: quality + number,
      name: long[quality] + " " + degreeNames[steps],
      steps,
      semitones: (naturals[steps] ?? 12) + diff,
    };
  }),
);
export const intervals = intervalRows
  .flat()
  .filter((v): v is Interval => v !== null)
  .sort((a, b) => a.semitones - b.semitones || a.steps - b.steps);

export function above(root: Pitch, i: Interval) {
  const step = root.step + i.steps;
  return pitch(step, root.midi + i.semitones - naturalMidi(step));
}

export const chordTypes = qualities.filter((q) => q.tones.length <= 4);
export function chord(root: Pitch, type: (typeof chordTypes)[number]) {
  return type.tones.map(([semitones, degree]) => {
    const steps = degree === "R" ? 0 : Number(degree.replace(/[^0-9]/g, "")) - 1;
    const step = root.step + steps;
    return pitch(step, root.midi + semitones - naturalMidi(step));
  });
}

// Circle readings use the sounding pitches. The staff can retain the last
// written voicing after key-up so a student can study or replay it.
export function reading(midis: number[], fifths: number, writtenNotes?: Pitch[]) {
  const result = analyze(midis, keyScale(fifths), fifths < 0);
  if (writtenNotes && result.names.size <= 2) {
    const pitches = sortNotes(writtenNotes.filter((n) => midis.includes(n.midi)));
    if (pitches.length === 1 && midis.length === 1) result.symbol = nameOf(pitches[0]);
    if (pitches.length === 2 && result.names.size === 2) {
      const [a, b] = pitches;
      const exact = intervals.find((i) => i.steps === b.step - a.step && i.semitones === b.midi - a.midi);
      if (exact && exact.steps < 7) result.symbol = intervalSymbol(exact.code);
    }
    pitches.forEach((n) => result.names.set(mod(n.midi), nameOf(n)));
  }
  return result;
}

export function describe(notes: Pitch[], fifths = 0) {
  if (notes.length === 1) return "MIDI " + notes[0].midi;
  return reading(
    notes.map((n) => n.midi),
    fifths,
    notes,
  ).symbol;
}

// Small links allow the existing pages and exercises to open an exact voicing.
export function scoreUrl(score: Score, instrument = "keyboard") {
  const query = new URLSearchParams({
    key: String(score.fifths),
    instrument,
    notes: score.notes.map((n) => n.step + "." + n.alter).join(","),
  });
  if (score.melodic) query.set("line", "1");
  return "/theory?" + query;
}
export function readScore(params: URLSearchParams): Score {
  const key = Number(params.get("key"));
  const fifths = signatures.includes(key) ? key : 0;
  if (!params.has("notes")) return { fifths, notes: [inKey(33, fifths)] };
  const notes: Pitch[] = [];
  for (const part of params.get("notes")!.split(",").slice(0, 8)) {
    if (!/^\d{1,2}\.-?[0-2]$/.test(part)) continue;
    const [step, alter] = part.split(".").map(Number);
    const n = pitch(step, alter);
    if (playable(n) && !notes.some((p) => p.step === n.step && p.alter === n.alter)) notes.push(n);
  }
  return { fifths, notes: sortNotes(notes), ...(params.get("line") === "1" ? { melodic: true } : {}) };
}

// Split alterations (e.g. both D flat and D sharp over C7) must retain
// their own sign. GrandStaff offsets the second head on the same step.
export function spellMidiChord(midis: number[], fifths: number): Pitch[] | null {
  const ordered = Array.from(new Set(midis)).sort((a, b) => a - b);
  if (ordered.length > 8 || ordered.some((m) => m < 36 || m > 91)) return null;
  const { names } = reading(ordered, fifths);
  return ordered.map((midi) => {
    const n = written(midi, names.get(mod(midi))!);
    return playable(n) ? n : fromMidi(midi, fifths);
  });
}
