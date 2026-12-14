import { pc } from "../backstage/components/circleModel";
import {
  reading,
  spellMidiChord,
  label,
  describe as describeNotes,
  readScore,
  scoreUrl,
  changeKey,
  nameOf,
  signatures,
} from "./pitch";

const symbol = (notes: number[], fifths = 0) => reading(notes, fifths).symbol;
const rooted = (offsets: number[], root = 48) => offsets.map((n) => n + root);

test("the live display reduces intervals, preserving just the perfect octave", () => {
  expect(symbol([])).toBe("");
  expect(symbol([60])).toBe("C");
  expect(symbol([60, 60])).toBe("C");
  expect(symbol([68], -4)).toBe("A♭");
  const names = ["♭2", "M2", "m3", "M3", "P4", "♯4", "P5", "m6", "M6", "m7", "M7", "P8"];
  for (const compound of [0, 12, 24]) {
    expect(names.map((_, i) => symbol([48 + compound + i + 1, 48]))).toEqual(names);
  }
  expect(symbol([59, 65])).toBe("d5");
  expect(symbol([60, 66], -6)).toBe("d5");
  expect(symbol([60, 67, 72])).toBe("P5");
  expect(describeNotes(spellMidiChord([60, 61], 0)!)).toBe("♭2");
  expect(describeNotes(spellMidiChord([60, 66], 0)!)).toBe("♯4");
});

test("common voicings and their colours transpose to all twelve roots", () => {
  const major = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
  const minor = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "G♯", "A", "B♭", "B"];
  const dim = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const cases: [number[], string, string[]?][] = [
    [[0, 4, 7], ""],
    [[0, 3, 7], "−", minor],
    [[0, 4, 8], "+"],
    [[0, 3, 6], "°", dim],
    [[0, 2, 7], "sus2"],
    [[0, 5, 7], "sus4"],
    [[0, 6, 7], "sus♯4"],
    [[0, 2, 7, 11], "Δ7sus2"],
    [[0, 2, 11], "Δ7sus2(omit5)"],
    [[0, 6, 11], "Δ7(♯11)"],
    [[0, 3, 11], "−maj7(omit5)", minor],
    [[0, 3, 10, 17], "−11(omit5)", minor],
    [[0, 4, 7, 9, 14], "6/9"],
    [[0, 3, 7, 9, 14], "−6/9", minor],
    [[0, 4, 7, 10], "7"],
    [[0, 4, 7, 11], "Δ7"],
    [[0, 3, 7, 10], "−7", minor],
    [[0, 3, 6, 9], "°7", dim],
    [[0, 3, 6, 10], "ø7", dim],
    [[0, 3, 7, 11], "−maj7", minor],
    [[0, 3, 7, 11, 14], "−maj9", minor],
    [[0, 4, 10], "7(omit5)"],
    [[0, 4, 11], "Δ7(omit5)"],
    [[0, 3, 10], "−7(omit5)", minor],
    [[0, 4, 10, 13], "7(♭9,omit5)"],
    [[0, 4, 10, 15], "7(♯9,omit5)"],
    [[0, 4, 6, 10], "7(♭5)"],
    [[0, 4, 6, 11], "Δ7(♭5)"],
    [[0, 4, 7, 10, 18], "7(♯11)"],
    [[0, 4, 8, 10], "7(♯5)"],
    [[0, 4, 7, 10, 20], "7(♭13)"],
    [[0, 4, 7, 10, 13], "7(♭9)"],
    [[0, 4, 7, 10, 15], "7(♯9)"],
    [[0, 4, 10, 13, 15], "7ALT"],
    [[0, 4, 7, 10, 13, 20], "7ALT"],
    [[0, 4, 10, 13, 18, 20], "7ALT"],
    [[0, 4, 7, 14], "add9"],
    [[0, 3, 7, 14], "−add9", minor],
    [[0, 4, 7, 10, 14], "9"],
    [[0, 4, 7, 11, 14], "Δ9"],
    [[0, 4, 8, 11, 14], "Δ9(♯5)"],
    [[0, 3, 7, 10, 14], "−9", minor],
    [[0, 3, 7, 10, 14, 17], "−11", minor],
    [[0, 3, 7, 10, 13, 17], "−11(♭9)", minor],
    [[0, 4, 7, 10, 14, 21], "13"],
    [[0, 4, 7, 10, 14, 18], "9(♯11)"],
    [[0, 4, 7, 11, 18], "Δ7(♯11)"],
    [[0, 4, 9, 11, 14, 18], "Δ7(♯11)"],
    [[0, 4, 7, 11, 14, 18], "Δ7(♯11)"],
  ];
  for (const [shape, suffix, roots = major] of cases) {
    roots.forEach((name, i) => {
      const notes = rooted(shape, 48 + i);
      expect(symbol(notes)).toBe(name + suffix);
      expect(symbol(notes.reverse())).toBe(name + suffix);
    });
  }
});

test("identify the harmony before appending the lowest sounding note", () => {
  expect(symbol([56, 57, 60])).toBe("A−maj7(omit5)/G♯");
  expect(spellMidiChord([56, 57, 60], 0)!.map(label)).toEqual(["G♯3", "A3", "C4"]);
  expect(symbol([50, 55, 57, 60])).toBe("A−11(omit5)/D");
  expect(symbol([52, 53, 59])).toBe("FΔ7(♯11)/E");
  expect(symbol([48, 52, 53, 55])).toBe("FΔ7sus2/C");
  expect(symbol([50, 54, 57, 60])).toBe("D7");
  expect(symbol([52, 55, 60, 72, 76])).toBe("C/E");
  expect(symbol([52, 58, 60])).toBe("C7(omit5)/E");
  expect(symbol([55, 58, 60, 61, 64])).toBe("C7(♭9)/G");
  expect(symbol([48, 51, 55, 56])).toBe("A♭Δ7/C");
  expect(symbol([48, 51, 55, 56, 58])).toBe("A♭Δ9/C");
  expect(symbol([43, 46, 48, 51, 56])).toBe("A♭Δ9/G");
  expect(symbol([45, 48, 52, 55])).toBe("A−7");
  expect(symbol([48, 52, 55, 57])).toBe("A−7/C");
  expect(symbol([48, 51, 55, 57])).toBe("Aø7/C");
  expect(symbol([21, 40, 45, 57, 60, 64, 81, 96, 108])).toBe("A−");
});

test("inversions, doubled roots and key press order do not override a clear root", () => {
  const shapes = [
    [0, 4, 7],
    [0, 3, 7],
    [0, 4, 7, 10],
    [0, 4, 7, 11],
    [0, 3, 7, 11],
    [0, 3, 7, 10],
    [0, 3, 6, 10],
    [0, 4, 7, 11, 14],
    [0, 3, 7, 10, 14, 17],
    [0, 3, 11],
    [0, 3, 10, 17],
    [0, 6, 11],
    [0, 2, 7, 11],
  ];
  for (let root = 48; root < 60; root++) {
    for (const shape of shapes) {
      const notes = rooted(shape, root);
      const original = reading(notes, 0);
      for (const distance of shape) {
        const low = root - 12 + (distance % 12);
        const expectedBass = original.names.get(low % 12);
        const inverted = [root + 12, ...notes, low].reverse();
        const expected = original.symbol + (distance === 0 ? "" : "/" + expectedBass);
        expect(symbol(inverted)).toBe(expected);
        expect(symbol(inverted.reverse())).toBe(expected);
      }
    }
  }
});

test("a signature overrides the fallback spelling, including parallel minor", () => {
  const pitches = [56, 59, 63];
  expect(symbol(pitches)).toBe("G♯−");
  const notes = spellMidiChord(pitches, 0)!;
  const flat = changeKey({ notes, fifths: 0 }, -4);
  expect(flat.notes.map(nameOf)).toEqual(["A♭", "C♭", "E♭"]);
  expect(describeNotes(flat.notes, -4)).toBe("A♭−");
  expect(symbol([47, 56, 63], -4)).toBe("A♭−/C♭");
  expect(symbol([47, 56, 63])).toBe("G♯−/B");
  expect(symbol([61, 65, 68], 3)).toBe("C♯");
  expect(symbol([54, 58, 61], -6)).toBe("G♭");
  expect(symbol([58, 61, 64], -1)).toBe("B♭°");
  expect(spellMidiChord([60, 64, 68, 70], 0)!.map(nameOf)).toEqual(["C", "E", "G♯", "B♭"]);
  expect(spellMidiChord([60, 64, 67, 68, 70], 0)!.map(nameOf)).toEqual(["C", "E", "G", "A♭", "B♭"]);
});

test("the slash bass keeps its spelling at the bottom of the keyboard", () => {
  const notes = spellMidiChord([36, 37, 40], 0)!;
  expect(describeNotes(notes)).toBe("C♯−maj7(omit5)/B♯");
  expect(notes.map(label)).toEqual(["B♯1", "C♯2", "E2"]);
  const score = { notes, fifths: 0 };
  expect(readScore(new URLSearchParams(scoreUrl(score).split("?")[1]))).toEqual(score);
  expect(spellMidiChord([35, 37, 40], 0)).toBeNull();
});

test("an altered chord can carry both ninths at the same staff position", () => {
  const notes = spellMidiChord([48, 52, 58, 61, 63, 66], 0)!;
  expect(notes.map(label)).toEqual(["C3", "E3", "B♭3", "D♭4", "D♯4", "G♭4"]);
  const saved = { fifths: 0, notes };
  expect(readScore(new URLSearchParams(scoreUrl(saved).split("?")[1]))).toEqual(saved);
  expect(describeNotes(notes)).toBe("C7ALT");
});

test("clusters and more than six pitch classes still light every played sector", () => {
  for (const notes of [
    [63, 62, 61],
    [58, 60, 62],
    [60, 61, 63, 65],
    [60, 62, 64, 66, 68, 70],
    [48, 52, 55, 59, 62, 66, 69],
  ]) {
    const { names, symbol } = reading(notes, 0);
    expect(symbol).toBe("");
    expect(names.size).toBe(notes.length);
  }
});

test("every pitch-class subset preserves pitch identity and the six-class limit", () => {
  const failures: number[] = [];
  for (let mask = 0; mask < 4096; mask++) {
    const notes = Array.from({ length: 12 }, (_, i) => 48 + i).filter((_, i) => mask & (1 << i));
    const { names, symbol } = reading(notes, 0);
    if (
      names.size !== notes.length ||
      notes.some((midi) => pc(names.get(midi % 12)!) !== midi % 12) ||
      (notes.length > 6 && symbol) ||
      /no[35]|10|12|15|[♯♭]8|m7♭5/.test(symbol)
    )
      failures.push(mask);
    if (symbol && notes.length >= 3) {
      const tonic = symbol.match(/^[A-G][♯♭]*/)?.[0]!;
      const root = pc(tonic);
      const has = (d: number) => names.has((root + d) % 12);
      const suffix = symbol.slice(tonic.length);
      const bass = notes[0] % 12;
      const slash = suffix.match(/\/([A-G][♯♭]*)$/)?.[1];
      if (
        !has(0) ||
        slash !== (root === bass ? undefined : names.get(bass)) ||
        (/^(7|9|11|13)/.test(suffix) && !has(4)) ||
        (has(4) && has(5)) ||
        (suffix.includes("♭5") && (!has(4) || has(7))) ||
        /sus♭2|−Δ/.test(suffix)
      )
        failures.push(mask);
    }
    if (notes.length <= 6) {
      const spelled = spellMidiChord(notes, signatures[mask % signatures.length]);
      if (!spelled || spelled.some((n, i) => n.midi !== notes[i])) failures.push(mask);
    }
  }
  expect(failures).toEqual([]);
});
