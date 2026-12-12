export const roots = [
  "C", "C♯", "D♭", "D", "D♯", "E♭", "E", "F", "F♯", "G♭", "G", "G♯", "A♭", "A", "A♯", "B♭", "B",
];

// Keep the main numeral on the baseline and set alterations above it.
export type ChordTone = readonly [number, string];
export const qualities: { name: string; symbol: string; upper?: string; tones: readonly ChordTone[] }[] = [
  { name: "major", symbol: "", tones: [[0,"R"],[4,"3"],[7,"5"]] },
  { name: "minor", symbol: "−", tones: [[0,"R"],[3,"♭3"],[7,"5"]] },
  { name: "diminished", symbol: "°", tones: [[0,"R"],[3,"♭3"],[6,"♭5"]] },
  { name: "augmented", symbol: "+", tones: [[0,"R"],[4,"3"],[8,"♯5"]] },
  { name: "major seventh", symbol: "Δ7", tones: [[0,"R"],[4,"3"],[7,"5"],[11,"7"]] },
  { name: "dominant seventh", symbol: "7", tones: [[0,"R"],[4,"3"],[7,"5"],[10,"♭7"]] },
  { name: "minor seventh", symbol: "−7", tones: [[0,"R"],[3,"♭3"],[7,"5"],[10,"♭7"]] },
  { name: "fully diminished seventh", symbol: "°7", tones: [[0,"R"],[3,"♭3"],[6,"♭5"],[9,"♭♭7"]] },
  { name: "half-diminished seventh", symbol: "ø7", tones: [[0,"R"],[3,"♭3"],[6,"♭5"],[10,"♭7"]] },
  { name: "minor major seventh", symbol: "−Δ7", tones: [[0,"R"],[3,"♭3"],[7,"5"],[11,"7"]] },
  { name: "major sixth", symbol: "6", tones: [[0,"R"],[4,"3"],[7,"5"],[9,"6"]] },
  { name: "minor sixth", symbol: "−6", tones: [[0,"R"],[3,"♭3"],[7,"5"],[9,"6"]] },
  { name: "major ninth", symbol: "Δ9", tones: [[0,"R"],[4,"3"],[7,"5"],[11,"7"],[2,"9"]] },
  { name: "dominant ninth", symbol: "9", tones: [[0,"R"],[4,"3"],[7,"5"],[10,"♭7"],[2,"9"]] },
  { name: "dominant seventh flat nine", symbol: "7", upper: "♭9", tones: [[0,"R"],[4,"3"],[7,"5"],[10,"♭7"],[1,"♭9"]] },
  { name: "dominant seventh sharp nine", symbol: "7", upper: "♯9", tones: [[0,"R"],[4,"3"],[7,"5"],[10,"♭7"],[3,"♯9"]] },
  { name: "minor ninth", symbol: "−9", tones: [[0,"R"],[3,"♭3"],[7,"5"],[10,"♭7"],[2,"9"]] },
  { name: "minor eleventh", symbol: "−11", tones: [[0,"R"],[3,"♭3"],[7,"5"],[10,"♭7"],[2,"9"],[5,"11"]] },
  { name: "major seventh sharp eleven", symbol: "Δ7", upper: "♯11", tones: [[0,"R"],[4,"3"],[7,"5"],[11,"7"],[6,"♯11"]] },
  { name: "altered dominant", symbol: "7", upper: "alt", tones: [[0,"R"],[4,"3"],[10,"♭7"],[1,"♭9"],[3,"♯9"],[6,"♭5"],[8,"♯5"]] },
];

// Hash the two coordinates separately so zooming never changes the chord at a point.
function sample(seed: number, position: number) {
  let x = seed ^ position;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

export type Cell = { x: number; y: number };

export function chordAt(seed: number, { x, y }: Cell) {
  const row = sample(seed, y);
  const root = roots[sample(row, 2 * x) % roots.length];
  const quality = qualities[sample(row, 2 * x + 1) % qualities.length];
  const spokenRoot = root.replace("♭", " flat").replace("♯", " sharp");
  return { root, quality, label: spokenRoot + " " + quality.name };
}

export const pens = [
  { name: "Red", ink: "#db402d" },
  { name: "Blue", ink: "#2a65c8" },
  { name: "Green", ink: "#008265" },
  { name: "Orange", ink: "#de8416" },
  { name: "Purple", ink: "#8751bb" },
  { name: "Pink", ink: "#cf4285" },
];

export const sizes = [2, 4, 8, 16, 32];
export const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

export function inView(cell: Cell, center: Cell, size: number) {
  const x = cell.x - center.x + size / 2;
  const y = cell.y - center.y + size / 2;
  return x >= 0 && x < size && y >= 0 && y < size;
}

// The ordered coordinates, not the visible labels or SVG, define each progression.
export type Progression = { points: Cell[]; past: Cell[][]; future: Cell[][] };
export type Edit = { type: "draw"; from: Cell; to: Cell } | { type: "undo" | "redo" | "clear" };

export function edit({ points, past, future }: Progression, action: Edit): Progression {
  if (action.type === "undo") {
    if (!past.length) return { points, past, future };
    return { points: past[past.length - 1], past: past.slice(0, -1), future: [...future, points] };
  }
  if (action.type === "redo") {
    if (!future.length) return { points, past, future };
    return { points: future[future.length - 1], past: [...past, points], future: future.slice(0, -1) };
  }
  let next: Cell[] = [];
  if (action.type === "draw") {
    const { from, to } = action;
    const tail = points[points.length - 1];
    // Taps add one chord. Dragging from the last dot continues the same phrase.
    const includeStart = !same(from, to) && (!tail || !same(tail, from));
    next = includeStart ? [...points, from, to] : [...points, to];
  }
  return { points: next, past: [...past.slice(-99), points], future: [] };
}
