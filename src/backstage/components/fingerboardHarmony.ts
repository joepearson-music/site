import { qualities, ChordTone } from "./chordBabelModel";
import { FingerboardNote, InstrumentConfiguration, getFingerboardNotes, pitchName } from "./fingerboardModel";

export const SCALES: Record<string, readonly ChordTone[]> = {
  major: [[0,"R"],[2,"2"],[4,"3"],[5,"4"],[7,"5"],[9,"6"],[11,"7"]],
  "harmonic minor": [[0,"R"],[2,"2"],[3,"♭3"],[5,"4"],[7,"5"],[8,"♭6"],[11,"7"]],
  "melodic minor": [[0,"R"],[2,"2"],[3,"♭3"],[5,"4"],[7,"5"],[9,"6"],[11,"7"]],
};
export const NOTES_PER_STRING = [2,3,4,5] as const;
export type NotesPerString = typeof NOTES_PER_STRING[number];
export type Overlay = { notes: FingerboardNote[]; labels: Map<string,string>; description: string; score: number };
const mod = (n: number) => (n % 12 + 12) % 12;
export function rootPC(root: string) {
  const natural: Record<string,number> = { C:0,D:2,E:4,F:5,G:7,A:9,B:11 };
  return mod(natural[root[0]] + (root.includes("♯") ? 1 : root.includes("♭") ? -1 : 0));
}
export function overlayStrings(instrument: InstrumentConfiguration) {
  return getFingerboardNotes({ ...instrument, semitones: instrument.fretted ? 17 : 15 });
}
function makeOverlay(notes: FingerboardNote[], root: string, tones: readonly ChordTone[], description: string, score: number): Overlay {
  const labels = new Map(notes.map(n => [n.id, mod(n.midi-rootPC(root)) === 0 ? root : tones.find(t => t[0] === mod(n.midi-rootPC(root)))![1]]));
  return { notes, labels, description, score };
}

/** Exact count on each used string except the final string, which may be shorter.
 * Use two octaves when capacity permits, otherwise one. */
export function scaleOctaves(instrument: InstrumentConfiguration, count: NotesPerString) {
  return instrument.openStrings.length * count >= 15 ? 2 : 1;
}
export function scaleOverlays(instrument: InstrumentConfiguration, root: string, scale: string, count: NotesPerString): Overlay[] {
  const tones = SCALES[scale];
  const strings = getFingerboardNotes({...instrument,semitones:24});
  const pc = rootPC(root);
  const octaves = scaleOctaves(instrument,count);
  const offsets = [...Array.from({length:octaves},(_,o)=>tones.map(t=>t[0]+12*o)).flat(),12*octaves];
  const result: Overlay[] = [];
  for (const start of strings.flat().filter(n=>mod(n.midi)===pc)) {
    const notes: FingerboardNote[] = [];
    for (let i=0;i<offsets.length;i++) {
      const row = strings[start.stringIndex+Math.floor(i/count)];
      const note = row?.find(n=>n.midi===start.midi+offsets[i]);
      if (!note) break;
      notes.push(note);
    }
    if (notes.length!==offsets.length) continue;
    const score = notes.reduce((sum,n,i)=>sum+(i?Math.abs(n.semitone-notes[i-1].semitone):0),0);
    const counts = strings.map((_,i)=>notes.filter(n=>n.stringIndex===i).length).filter(Boolean);
    result.push(makeOverlay(notes,root,tones,pitchName(start.midi,root.includes("♭"))+" – "+pitchName(start.midi+12*octaves,root.includes("♭"))+" · "+counts.join("–")+" notes per string",score));
  }
  return result.sort((a,b)=>a.notes[0].semitone-b.notes[0].semitone || a.score-b.score || a.notes[0].midi-b.notes[0].midi);
}

export function neckPosition(notes: FingerboardNote[]) {
  const stopped = notes.filter(n=>n.semitone>0).map(n=>n.semitone);
  return stopped.length ? Math.min(...stopped) : 0;
}

/** Extended harmonies keep root, third, seventh and defining extension first.
 * Altered dominant requires at least one alteration; other alterations are optional. */
function requiredTones(quality: string, tones: readonly ChordTone[]) {
  if (quality === "altered dominant") return [0,4,10];
  if (tones.length <= 4) return tones.map(t=>t[0]);
  return tones.filter(t=>t[1] !== "5" && !(quality === "minor eleventh" && t[1] === "9")).map(t=>t[0]);
}
export function chordOverlays(instrument: InstrumentConfiguration, root: string, quality: string): Overlay[] {
  const tones = qualities.find(q=>q.name===quality)!.tones;
  const pc = rootPC(root);
  const strings = overlayStrings(instrument);
  const required = requiredTones(quality,tones);
  const result: Overlay[] = [];
  const guitar = !!instrument.fretted;
  const maxSpan = guitar ? 4 : instrument.id === "cello" ? 4 : 5;
  const choices = strings.map(row=>row.filter(n=>tones.some(t=>t[0]===mod(n.midi-pc))));
  function visit(i: number, notes: FingerboardNote[]) {
    const stopped = notes.filter(n=>n.semitone>0).map(n=>n.semitone);
    const span = stopped.length ? Math.max(...stopped)-Math.min(...stopped) : 0;
    if (span > maxSpan) return;
    if (i < strings.length) {
      if (guitar) visit(i+1,notes);
      for (const n of choices[i]) visit(i+1,[...notes,n]);
      return;
    }
    if (notes.length < (guitar ? 3 : 4)) return;
    const pcs = new Set(notes.map(n=>mod(n.midi-pc)));
    if (!required.every(t=>pcs.has(t))) return;
    if (quality==="altered dominant" && ![1,3,6,8].some(t=>pcs.has(t))) return;
    // Approximate finger count: a barre can cover equal frets only if no
    // intervening sounding string is stopped lower or left open.
    if (guitar) {
      let fingers = 0;
      for (const fret of Array.from(new Set(stopped))) {
        const group = notes.filter(n=>n.semitone===fret);
        fingers++;
        for (let j=1;j<group.length;j++) {
          if (notes.some(n=>n.stringIndex>group[j-1].stringIndex && n.stringIndex<group[j].stringIndex && n.semitone<fret)) fingers++;
        }
      }
      if (fingers>4) return;
    }
    const omitted = tones.filter(t=>!pcs.has(t[0]));
    const bass = notes.reduce((a,b)=>a.midi<b.midi?a:b);
    const score = span*1.5 + (stopped.length ? Math.min(...stopped)*.18 : 0) +
      (mod(bass.midi-pc)===0?0:2) + omitted.length*5 - (guitar?notes.length*.35:0);
    const description = (guitar ? "Fret position "+neckPosition(notes)+" · " : "Position "+neckPosition(notes)+" · ") + notes.map(n=>pitchName(n.midi,root.includes("♭"))).join(" – ") +
      (omitted.length ? " · Omitted: "+omitted.map(t=>t[1]).join(", ") : "");
    result.push(makeOverlay(notes,root,tones,description,score));
  }
  visit(0,[]);
  // Keep the strongest candidates at each position, rather than truncating
  // the entire list at the low end of the neck.
  const groups = new Map<number,Overlay[]>();
  for (const candidate of result) {
    const position = neckPosition(candidate.notes);
    const group = groups.get(position) ?? [];
    group.push(candidate);
    groups.set(position,group);
  }
  return Array.from(groups.keys()).sort((a,b)=>a-b).flatMap(position=>
    groups.get(position)!.sort((a,b)=>a.score-b.score).slice(0,8));
}
