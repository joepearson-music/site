export const roots = [
  "C", "C♯", "D♭", "D", "D♯", "E♭", "E", "F", "F♯", "G♭", "G", "G♯", "A♭", "A", "A♯", "B♭", "B",
];

// Keep the main numeral on the baseline and set alterations above it.
export const qualities = [
  { name: "major", symbol: "" },
  { name: "minor", symbol: "−" },
  { name: "diminished", symbol: "°" },
  { name: "augmented", symbol: "+" },
  { name: "major seventh", symbol: "Δ7" },
  { name: "dominant seventh", symbol: "7" },
  { name: "minor seventh", symbol: "−7" },
  { name: "fully diminished seventh", symbol: "°7" },
  { name: "half-diminished seventh", symbol: "ø7" },
  { name: "minor major seventh", symbol: "−Δ7" },
  { name: "major sixth", symbol: "6" },
  { name: "minor sixth", symbol: "−6" },
  { name: "major ninth", symbol: "Δ9" },
  { name: "dominant ninth", symbol: "9" },
  { name: "dominant seventh flat nine", symbol: "7", upper: "♭9" },
  { name: "dominant seventh sharp nine", symbol: "7", upper: "♯9" },
  { name: "minor ninth", symbol: "−9" },
  { name: "minor eleventh", symbol: "−11" },
  { name: "major seventh sharp eleven", symbol: "Δ7", upper: "♯11" },
  { name: "altered dominant", symbol: "7", upper: "alt" },
];

// Mix the position with the session seed so previous chords can be recovered
// in either direction without storing a growing list of rows.
function sample(seed: number, position: number) {
  let x = seed ^ position;
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}

export function chordAt(seed: number, position: number) {
  const root = roots[sample(seed, 2 * position) % roots.length];
  const quality = qualities[sample(seed, 2 * position + 1) % qualities.length];
  const spokenRoot = root.replace("♭", " flat").replace("♯", " sharp");
  return { root, quality, label: spokenRoot + " " + quality.name };
}
