/** Instrument data and twelve-tone equal-temperament pitch calculations. */
export interface InstrumentConfiguration {
  id: string;
  name: string;
  openStrings: readonly number[]; // MIDI, lowest string first
  semitones: number;
  fretted?: boolean;
  routeSlug?: string;
}

export const INSTRUMENTS: Record<string, InstrumentConfiguration> = {
  violin: { id: "violin", name: "Violin", openStrings: [55, 62, 69, 76], semitones: 12 },
  viola: { id: "viola", name: "Viola", openStrings: [48, 55, 62, 69], semitones: 12 },
  cello: { id: "cello", name: "Cello", openStrings: [36, 43, 50, 57], semitones: 12 },
  guitar: { id: "guitar", name: "Guitar", openStrings: [40, 45, 50, 55, 59, 64], semitones: 12, fretted: true, routeSlug: "fretboard" },
  bassGuitar: { id: "bass-guitar", name: "Bass guitar", openStrings: [28, 33, 38, 43], semitones: 12 },
};

// Instruments exposed in the Backstage navigation.
export const FINGERBOARDS = [INSTRUMENTS.violin, INSTRUMENTS.viola, INSTRUMENTS.cello, INSTRUMENTS.guitar];

export function fingerboardPath(instrument: InstrumentConfiguration): string {
  return instrument.id === "guitar" ? "/theory/instruments?instrument=guitar" : `/theory/instruments?instrument=${instrument.id}`;
}

const SHARPS = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"] as const;
const FLATS = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"] as const;

export function pitchClass(midi: number, flats = false): string {
  return (flats ? FLATS : SHARPS)[((midi % 12) + 12) % 12];
}

export function pitchName(midi: number, flats = false): string {
  return `${pitchClass(midi, flats)}${Math.floor(midi / 12) - 1}`;
}

export function spokenPitchName(midi: number, flats = false): string {
  return `${pitchClass(midi, flats).replace("♯", " sharp").replace("♭", " flat")} ${Math.floor(midi / 12) - 1}`;
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export interface FingerboardNote {
  id: string;
  stringIndex: number;
  stringName: string;
  semitone: number;
  midi: number;
  label: string;
  name: string;
  accessibilityLabel: string;
}

/** One array per string; positions run from the open string to its octave. */
export function getFingerboardNotes(config: InstrumentConfiguration): FingerboardNote[][] {
  return config.openStrings.map((openMidi, stringIndex) =>
    Array.from({ length: config.semitones + 1 }, (_, semitone) => {
      const midi = openMidi + semitone;
      const stringName = pitchClass(openMidi);
      return {
        id: `${config.id}-${stringIndex}-${semitone}`,
        stringIndex,
        stringName,
        semitone,
        midi,
        label: pitchClass(midi),
        name: pitchName(midi),
        accessibilityLabel: `${spokenPitchName(midi)}, ${stringName} string`,
      };
    })
  );
}
