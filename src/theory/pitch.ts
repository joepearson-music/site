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
    n.step >= low &&
    n.step <= high &&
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
  const notes = score.notes.map((n) => {
    const next = fromMidi(n.midi, fifths);
    return playable(next) ? next : n;
  });
  // Keep manually written unisons and split accidentals distinct.
  if (new Set(notes.map((n) => n.step)).size !== notes.length) return { ...score, fifths };
  return { ...score, notes, fifths };
}

// One note per staff position. An accidental replaces the one on that line.
export function place(notes: Pitch[], n: Pitch, stack: boolean) {
  if (!stack) return [n];
  const other = notes.filter((p) => p.step !== n.step);
  if (notes.some((p) => p.step === n.step && p.alter === n.alter)) return other;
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

// Match the pitch-class set, including inversions and octave doublings.
// Try the bass first for ambiguous collections such as C6 and Am7/C.
function harmony(midis: number[]) {
  const pcs = Array.from(new Set(midis.map(mod)));
  if (pcs.length !== 3 && pcs.length !== 4) return;
  for (const root of pcs) {
    const type = chordTypes.find(
      (q) =>
        q.tones.length === pcs.length &&
        q.tones.every(([interval]) => pcs.includes(mod(root + interval))),
    );
    if (type) return { root, type };
  }
}

export function describe(notes: Pitch[]) {
  const [root, second] = notes;
  if (!root) return "";
  if (!second) return "MIDI " + root.midi;
  if (notes.length === 2) {
    const i = intervals.find(
      (v) => v.steps === second.step - root.step && v.semitones === second.midi - root.midi,
    );
    if (i) return i.name;
    const d = second.midi - root.midi;
    return d + " semitone" + (d === 1 ? "" : "s");
  }
  const match = harmony(notes.map((n) => n.midi));
  if (!match) return notes.length + " notes";
  const tonic = notes.find((n) => mod(n.midi) === match.root)!;
  return nameOf(tonic) + " " + match.type.name + (tonic === root ? "" : " / " + nameOf(root));
}

// Small links allow the existing pages and exercises to open an exact voicing.
export function scoreUrl(score: Score, instrument = "guitar", path = "/theory") {
  const query = new URLSearchParams({
    key: String(score.fifths),
    instrument,
    notes: score.notes.map((n) => n.step + "." + n.alter).join(","),
  });
  if (score.melodic) query.set("line", "1");
  return path + "?" + query;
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
    if (playable(n) && !notes.some((p) => p.step === n.step)) notes.push(n);
  }
  return { fifths, notes: sortNotes(notes), ...(params.get("line") === "1" ? { melodic: true } : {}) };
}

// In a MIDI chord such as C and C sharp, try alternate spellings before
// dropping a pitch. A single written line can't carry two different signs.
export function spellMidiChord(midis: number[], fifths: number): Pitch[] | null {
  const ordered = Array.from(new Set(midis)).sort((a, b) => a - b);
  if (ordered.length > 8 || ordered.some((m) => m < 36 || m > 91)) return null;
  const match = harmony(ordered);
  if (match) {
    const root = fromMidi(60 + match.root, fifths);
    const tones = chord(root, match.type);
    const spelled = ordered.map((midi) => {
      const tone = tones.find((n) => mod(n.midi) === mod(midi))!;
      return written(midi, nameOf(tone));
    });
    if (spelled.every(playable) && new Set(spelled.map((n) => n.step)).size === ordered.length)
      return spelled;
  }
  const result: Pitch[] = [];
  function add(index: number): boolean {
    if (index === ordered.length) return true;
    const midi = ordered[index];

    const first = fromMidi(midi, fifths);
    const other = [first.step - 1, first.step + 1].map((step) => pitch(step, midi - naturalMidi(step)));
    for (const next of [first, ...other]) {
      if (!playable(next) || Math.abs(next.alter) > 1 || next.step <= (result[index - 1]?.step ?? 0))
        continue;
      result.push(next);
      if (add(index + 1)) return true;
      result.pop();
    }
    return false;
  }
  return add(0) ? result : null;
}
