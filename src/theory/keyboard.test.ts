import { pianoKeys } from "./Piano";
import {
  pitch,
  spellMidiChord,
  label,
  nameOf,
  describe as describeNotes,
  scoreUrl,
  readScore,
  fromMidi,
  chord,
  playable,
} from "./pitch";
import {
  scales,
  scaleNotes,
  initial,
  nextQuestion,
  chordChoices,
  invert,
  scaleChoices,
} from "./questions";

test("the whole piano and the notation range have contiguous MIDI keys", () => {
  for (const [first, last, count] of [
    [21, 108, 52],
    [36, 91, 33],
  ]) {
    const { keys, whites } = pianoKeys(first, last);
    expect(whites).toBe(count);
    expect(keys.map((k) => k.midi)).toEqual(
      Array.from({ length: last - first + 1 }, (_, i) => i + first),
    );
    expect(keys.filter((k) => k.black)).toHaveLength(last - first + 1 - count);
    expect(keys.filter((k) => !k.black).every((k) => fromMidi(k.midi, 0).alter === 0)).toBe(true);
    for (const k of keys) expect(fromMidi(k.midi, 0).midi).toBe(k.midi);
  }
  expect(label(fromMidi(21, 0))).toBe("A0");
  expect(label(fromMidi(108, 0))).toBe("C8");
});
test("played chords keep the third spelled as a third, including inversions", () => {
  expect(spellMidiChord([60, 63, 67], 0)?.map(label)).toEqual(["C4", "E♭4", "G4"]);
  expect(describeNotes(spellMidiChord([52, 55, 60], 0)!)).toBe("C major / E");
  expect(describeNotes(spellMidiChord([48, 60, 64, 67, 72], 0)!)).toBe("C major");
});
test("scale practice distinguishes raised sixths and sevenths and preserves the written line", () => {
  const a = pitch(33);
  expect(scaleNotes(a, scales["Harmonic minor"]).map(nameOf).join(" ")).toBe("A B C D E F G♯ A");
  expect(scaleNotes(a, scales["Melodic minor"]).map(nameOf).join(" ")).toBe("A B C D E F♯ G♯ A");
  expect(scaleNotes(a, scales["Natural minor"]).map(nameOf).join(" ")).toBe("A B C D E F G A");
  for (const group of ["scales", "modes"] as const) {
    const options = { ...initial, scaleGroup: group, scaleSignatures: true };
    const types: Record<string, readonly number[]> = scaleChoices(options);
    expect(Object.keys(types)).toHaveLength(group === "modes" ? 7 : 4);
    for (let i = 0; i < 100; i++) {
      const q = nextQuestion("scale", options);
      expect(q.notes.every(playable)).toBe(true);
      expect(q.notes.map((n) => n.midi - q.notes[0].midi)).toEqual([...types[q.answer], 12]);
      const score = readScore(new URLSearchParams(scoreUrl(q, "keyboard").split("?")[1]));
      expect(score.melodic).toBe(true);
      expect(score.notes).toEqual(q.notes);
    }
  }
});
test("all nine chord families retain their pitches in every inversion", () => {
  const all = chordChoices(initial);
  expect(all).toHaveLength(9);
  expect(chordChoices({ ...initial, chordGroup: "triads" })).toHaveLength(4);
  expect(chordChoices({ ...initial, chordGroup: "sevenths" })).toHaveLength(5);
  for (const { type } of all) {
    const c = chord(pitch(28), type);
    for (let i = 0; i < c.length; i++) {
      const tones = invert(c, i);
      expect(tones[0].midi).toBe(c[i].midi);
      expect(tones.map((n) => n.midi % 12).sort()).toEqual(c.map((n) => n.midi % 12).sort());
      expect(tones.every((n, j) => j === 0 || tones[j - 1].midi < n.midi)).toBe(true);
    }
  }
  for (const register of ["treble", "bass"] as const) {
    for (let i = 0; i < 150; i++) {
      const q = nextQuestion("chord", { ...initial, register, inversions: true });
      expect(q.notes.every((n) => playable(n) && (n.step >= 28) === (register === "treble"))).toBe(true);
      const quality = all.find((c) => c.answer === q.answer)!.type;
      expect(
        q.notes.some((root) =>
          quality.tones.every(([distance]) =>
            q.notes.some((n) => n.midi % 12 === (root.midi + distance) % 12),
          ),
        ),
      ).toBe(true);
    }
  }
});
