import {
  Score,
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

export type Drill = "note" | "keysig" | "interval";
export type Settings = {
  register: "both" | "treble" | "bass";
  notes: "natural" | "chromatic" | "keys";
  tonality: "major" | "minor" | "mixed";
  limit: number;
  intervals: "common" | "all";
  signatures: boolean;
};
export const initial: Settings = {
  register: "both",
  notes: "chromatic",
  tonality: "major",
  limit: 7,
  intervals: "all",
  signatures: true,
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
