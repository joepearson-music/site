import { getFingerboardNotes, INSTRUMENTS, midiToFrequency, pitchName } from "./fingerboardModel";

test("the violin has exactly 52 correctly mapped positions", () => {
  const strings = getFingerboardNotes(INSTRUMENTS.violin);
  expect(strings).toHaveLength(4);
  expect(strings.map(string => string.length)).toEqual([13, 13, 13, 13]);
  expect(strings.map(string => string[0].label)).toEqual(["G", "D", "A", "E"]);
  expect(strings.map(string => string[12].label)).toEqual(["G", "D", "A", "E"]);
  expect(strings.map(string => string[0].midi)).toEqual([55, 62, 69, 76]);
  expect(strings.map(string => string[12].midi)).toEqual([67, 74, 81, 88]);
  for (const string of strings) {
    string.forEach((note, offset) => expect(note.midi).toBe(string[0].midi + offset));
  }
  expect(strings[0][6].name).toBe("C♯4");
  expect(strings[0][6].accessibilityLabel).toBe("C sharp 4, G string");
});

test("equal temperament yields the expected frequencies", () => {
  expect(midiToFrequency(69)).toBeCloseTo(440, 10);
  expect(midiToFrequency(81)).toBeCloseTo(880, 10);
  expect(midiToFrequency(55)).toBeCloseTo(195.99771799, 7);
  expect(pitchName(88)).toBe("E6");
});

test("other tunings are data-driven, not hard-coded in the pitch mapper", () => {
  expect(getFingerboardNotes(INSTRUMENTS.guitar)).toHaveLength(6);
  expect(getFingerboardNotes(INSTRUMENTS.cello)[0][0].name).toBe("C2");
  expect(getFingerboardNotes(INSTRUMENTS.bassGuitar)[0][0].name).toBe("E1");
});

test("standard guitar tuning maps every fret from E2 through E5", () => {
  const strings = getFingerboardNotes(INSTRUMENTS.guitar);
  expect(strings.map(row => row[0].name)).toEqual(["E2", "A2", "D3", "G3", "B3", "E4"]);
  expect(strings.map(row => row[12].name)).toEqual(["E3", "A3", "D4", "G4", "B4", "E5"]);
  expect(strings.flat()).toHaveLength(78);
  const tuning = [40, 45, 50, 55, 59, 64];
  strings.forEach((row, string) => row.forEach((note, fret) => {
    expect(note.midi).toBe(tuning[string] + fret);
    expect(midiToFrequency(note.midi)).toBeCloseTo(440 * 2 ** ((tuning[string] + fret - 69) / 12), 10);
  }));
  expect(midiToFrequency(40)).toBeCloseTo(82.406889, 5);
  expect(midiToFrequency(64)).toBeCloseTo(329.627557, 5);
  expect(midiToFrequency(76)).toBeCloseTo(659.255114, 5);
});
