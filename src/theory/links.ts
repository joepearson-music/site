import { Mode, chordNotes, mod, pc } from "../backstage/components/circleModel";
import { FingerboardNote } from "../backstage/components/fingerboardModel";
import { keyForName, fromMidi, playable, scoreUrl, sortNotes, written } from "./pitch";

export function circleScoreUrl(root: string, mode: Mode, quality: string | null, modeRoot: string) {
  // The signature belongs to the parent Ionian scale, even for modal triads.
  let fifths = keyForName(modeRoot || root || "C");
  if (modeRoot) {
    const shift: Record<Mode, number> = {
      Ionian: 0,
      Dorian: -2,
      Phrygian: -4,
      Lydian: 1,
      Mixolydian: -1,
      Aeolian: -3,
      Locrian: -5,
    };
    fifths += shift[mode];
    if (fifths < -7) fifths += 12;
    if (fifths > 7) fifths -= 12;
  }
  if (!root) return scoreUrl({ fifths, notes: [] });
  const base = 60 + pc(root);
  if (!quality || quality === "chromatic") return scoreUrl({ fifths, notes: [written(base, root)] });
  const notes = chordNotes(root, quality).map((t) => {
    const degree = Number(t.degree.replace(/[^0-9]/g, ""));
    const midi = base + mod(t.pc - base) + (degree >= 8 ? 12 : 0);
    const n = written(midi, t.name);
    return playable(n) ? n : fromMidi(midi, fifths);
  });
  return scoreUrl({ fifths, notes: sortNotes(notes) });
}

export function fingerboardScoreUrl(
  instrument: string,
  mode: string,
  root: string,
  scale: string,
  quality: string,
  flats: boolean,
  selected: FingerboardNote,
  overlay?: FingerboardNote[],
) {
  const chord = mode === "Chord";
  const fifths =
    chord || mode === "Scale"
      ? keyForName(root, chord ? quality.startsWith("minor") : scale.includes("minor"))
      : 0;
  const source = chord && overlay?.length ? overlay : [selected];
  const tones = chord ? chordNotes(root, quality) : [];
  const notes = source
    .map((n) => {
      const tone = tones.find((t) => t.pc === mod(n.midi));
      const spelled = tone && written(n.midi, tone.name);
      return spelled && playable(spelled)
        ? spelled
        : fromMidi(n.midi, flats && fifths === 0 ? -1 : fifths);
    })
    .filter(playable);
  return scoreUrl({ fifths, notes: sortNotes(notes) }, instrument);
}
