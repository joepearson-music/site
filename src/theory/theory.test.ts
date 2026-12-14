import { FINGERBOARDS, getFingerboardNotes } from "../backstage/components/fingerboardModel";
import { pc } from "../backstage/components/circleModel";
import { signatureSteps } from "./GrandStaff";
import {
  pitch,
  signatures,
  keyName,
  letter,
  fromMidi,
  inKey,
  nameOf,
  above,
  intervals,
  label,
  spellMidiChord,
  readScore,
  changeKey,
  scoreUrl,
  chord,
  chordTypes,
} from "./pitch";
import { initial, nextQuestion, keyAnswers } from "./questions";
import { circleScoreUrl, fingerboardScoreUrl } from "./links";

const parse = (url: string) => readScore(new URLSearchParams(url.split("?")[1]));

test("all 15 key signatures use the right letter, octave, order and relative minor", () => {
  expect(signatures.map((f) => keyName(f)).join(" ")).toBe("C♭ G♭ D♭ A♭ E♭ B♭ F C G D A E B F♯ C♯");
  expect(signatures.map((f) => keyName(f, true)).join(" ")).toBe("A♭ E♭ B♭ F C G D A E B F♯ C♯ G♯ D♯ A♯");
  expect(signatureSteps(7, false)).toEqual([38, 35, 39, 36, 33, 37, 34]);
  expect(signatureSteps(-7, true)).toEqual([20, 23, 19, 22, 18, 21, 17]);
  for (const f of signatures) {
    for (const bass of [false, true]) {
      const steps = signatureSteps(f, bass);
      expect(steps.map(letter).join("")).toBe((f < 0 ? "BEADGCF" : "FCGDAEB").slice(0, Math.abs(f)));
      expect(steps.every((s) => inKey(s, f).alter === Math.sign(f))).toBe(true);
    }
  }
});

test("MIDI pitch stays stable across all four boards and 15 signatures", () => {
  for (const instrument of FINGERBOARDS) {
    const board = getFingerboardNotes(instrument).flat();
    for (const f of signatures) {
      expect(
        board.every((n) => {
          const p = fromMidi(n.midi, f);
          return p.midi === n.midi && pc(nameOf(p)) === n.midi % 12;
        }),
      ).toBe(true);
    }
    for (const note of board) {
      const url = fingerboardScoreUrl(instrument.id, "Normal", "C", "major", "major", false, note);
      expect(parse(url).notes[0].midi).toBe(note.midi);
    }
  }
  expect(label(fromMidi(60, 7))).toBe("B♯3");
  expect(label(fromMidi(59, -7))).toBe("C♭4");
  expect(label(fromMidi(60, 3))).toBe("C4");
  expect(label(fromMidi(68, 3))).toBe("G♯4");
  expect(label(fromMidi(68, -4))).toBe("A♭4");
});

test("single sonority preserves letter spelling and accidentals independently of sound", () => {
  const c = pitch(28);
  const iv = (code: string) => above(c, intervals.find((i) => i.code === code)!);
  expect(intervals).toHaveLength(25);
  expect([iv("A4"), iv("d5")].map((n) => n.midi)).toEqual([66, 66]);
  expect([iv("A4"), iv("d5")].map((n) => n.tpc)).toEqual([20, 8]);
  expect([iv("A4"), iv("d5")].map(label)).toEqual(["F♯4", "G♭4"]);
  const seventh = chord(c, chordTypes.find((q) => q.name === "fully diminished seventh")!);
  expect(seventh.map(label)).toEqual(["C4", "E♭4", "G♭4", "B♭♭4"]);
  const score = { notes: seventh, fifths: -3 };
  expect(parse(scoreUrl(score))).toEqual(score);
  expect(changeKey(score, 4).notes.map((n) => n.midi)).toEqual([60, 63, 66, 69]);
  expect(spellMidiChord([60, 61, 64], 0)?.map(label)).toEqual(["B♯3", "C♯4", "E4"]);
  expect(spellMidiChord([60, 61, 64, 70], 0)?.map(label)).toEqual(["C4", "D♭4", "E4", "B♭4"]);
  expect(spellMidiChord([88, 64, 76, 52], 0)?.map(label)).toEqual(["E3", "E4", "E5", "E6"]);
  expect(spellMidiChord([20], 0)).toBeNull();
});

test("a modal triad carries its original key and precise pitch names into notation", () => {
  const a = parse(circleScoreUrl("C♯", "Ionian", "minor", "A"));
  expect(a.fifths).toBe(3);
  expect(a.notes.map(label)).toEqual(["C♯4", "E4", "G♯4"]);
  expect(parse(circleScoreUrl("D", "Dorian", null, "D")).fifths).toBe(0);
});

test("each generated question has an available, correctly spelled answer", () => {
  for (let i = 0; i < 250; i++) {
    const settings = { ...initial, tonality: "mixed" as const };
    const k = nextQuestion("keysig", settings);
    expect(keyAnswers(settings, k)).toContain(k.answer);
    const q = nextQuestion("interval", settings);
    const [a, b] = q.notes;
    const interval = intervals.find((n) => n.code === q.answer)!;
    expect([b.step - a.step, b.midi - a.midi]).toEqual([interval.steps, interval.semitones]);
    expect(q.notes.every((n) => Math.abs(n.alter) <= 1)).toBe(true);
    const n = nextQuestion("note", { ...initial, notes: "keys" });
    expect(n.answer).toBe(nameOf(inKey(n.notes[0].step, n.fifths)));
  }
});
