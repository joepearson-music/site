import { qualities, ChordTone } from "./chordBabelModel";
import { FingerboardNote, InstrumentConfiguration, getFingerboardNotes, pitchName } from "./fingerboardModel";

export const SCALES: Record<string, readonly ChordTone[]> = {
  major: [[0,"R"],[2,"2"],[4,"3"],[5,"4"],[7,"5"],[9,"6"],[11,"7"]],
  "harmonic minor": [[0,"R"],[2,"2"],[3,"♭3"],[5,"4"],[7,"5"],[8,"♭6"],[11,"7"]],
  "melodic minor": [[0,"R"],[2,"2"],[3,"♭3"],[5,"4"],[7,"5"],[9,"6"],[11,"7"]],
};
export const SHAPES = ["C","A","G","E","D"] as const;
export type Shape = typeof SHAPES[number];
export type Overlay = { notes: FingerboardNote[]; labels: Map<string,string>; description: string; score: number };
const mod = (n: number) => (n % 12 + 12) % 12;
export function rootPC(root: string) {
  const natural: Record<string,number> = { C:0,D:2,E:4,F:5,G:7,A:9,B:11 };
  return mod(natural[root[0]] + (root.includes("♯") ? 1 : root.includes("♭") ? -1 : 0));
}
const templates: Record<Shape, number[]> = {
  C: [-1,3,2,0,1,0], A: [-1,0,2,2,2,0], G: [3,2,0,0,0,3],
  E: [0,2,2,1,0,0], D: [-1,-1,0,2,3,2],
};
export function cagedTemplate(root: string, shape: Shape) {
  const shift = mod(rootPC(root) - rootPC(shape));
  return templates[shape].map(f => f < 0 ? -1 : f + shift);
}
export function overlayStrings(instrument: InstrumentConfiguration) {
  return getFingerboardNotes({ ...instrument, semitones: instrument.fretted ? 17 : 15 });
}
function makeOverlay(notes: FingerboardNote[], root: string, tones: readonly ChordTone[], description: string, score: number): Overlay {
  const labels = new Map(notes.map(n => [n.id, mod(n.midi-rootPC(root)) === 0 ? root : tones.find(t => t[0] === mod(n.midi-rootPC(root)))![1]]));
  return { notes, labels, description, score };
}

/** Two octaves, ascending melodic minor (same pitches on return). Dynamic programming
 * chooses an ascending string route, minimizing shifts and favoring the CAGED region. */
export function scaleOverlays(instrument: InstrumentConfiguration, root: string, scale: string, shape: Shape): Overlay[] {
  const tones = SCALES[scale];
  const strings = overlayStrings(instrument);
  const all = strings.flat();
  const pc = rootPC(root);
  const template = cagedTemplate(root, shape).filter(f => f >= 0);
  const lo = Math.min(...template), hi = Math.max(...template);
  const local = (n: FingerboardNote) => instrument.fretted
    ? 1.5 * Math.max(0, lo - n.semitone, n.semitone - hi)
    : n.semitone * .15;
  const offsets = [...tones.map(t=>t[0]), ...tones.map(t=>t[0]+12),24];
  const result: Overlay[] = [];
  for (const start of all.filter(n => mod(n.midi) === pc)) {
    let states = [{ notes: [start], score: local(start) + (start.semitone === 0 ? 0 : .5) }];
    for (const offset of offsets.slice(1)) {
      const next: typeof states = [];
      for (const n of all.filter(n => n.midi === start.midi + offset)) {
        const candidates = states.filter(s => s.notes[s.notes.length-1].stringIndex <= n.stringIndex).map(s => {
          const prev = s.notes[s.notes.length-1];
          const change = Math.abs(n.semitone-prev.semitone);
          const same = n.stringIndex === prev.stringIndex;
          const cost = local(n) + (same ? .12*change : .5 + .45*change) + Math.max(0,change-4)*.6;
          return { notes: [...s.notes,n], score:s.score+cost };
        }).sort((a,b)=>a.score-b.score);
        if (candidates.length) next.push(candidates[0]);
      }
      states = next;
      if (!states.length) break;
    }
    const best = states.sort((a,b)=>a.score-b.score)[0];
    if (best && best.notes.length === 15) result.push(makeOverlay(best.notes,root,tones,
      pitchName(start.midi,root.includes("♭"))+" – "+pitchName(start.midi+24,root.includes("♭")),best.score));
  }
  return result.sort((a,b)=>a.score-b.score || a.notes[0].midi-b.notes[0].midi);
}

/** Extended harmonies keep root, third, seventh and defining extension first.
 * Altered dominant requires at least one alteration; other alterations are optional. */
function requiredTones(quality: string, tones: readonly ChordTone[]) {
  if (quality === "altered dominant") return [0,4,10];
  if (tones.length <= 4) return tones.map(t=>t[0]);
  return tones.filter(t=>t[1] !== "5" && !(quality === "minor eleventh" && t[1] === "9")).map(t=>t[0]);
}
export function chordOverlays(instrument: InstrumentConfiguration, root: string, quality: string, shape: Shape): Overlay[] {
  const tones = qualities.find(q=>q.name===quality)!.tones;
  const pc = rootPC(root);
  const strings = overlayStrings(instrument);
  const template = cagedTemplate(root,shape);
  const frets = template.filter(f=>f>=0);
  const lo = Math.min(...frets), hi = Math.max(...frets);
  const required = requiredTones(quality,tones);
  const result: Overlay[] = [];
  const guitar = !!instrument.fretted;
  const maxSpan = guitar ? 4 : instrument.id === "cello" ? 4 : 5;
  const choices = strings.map(row=>row.filter(n=>tones.some(t=>t[0]===mod(n.midi-pc)) &&
    (!guitar || (n.semitone >= Math.max(0,lo-1) && n.semitone <= hi+2))));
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
    const distance = guitar ? notes.reduce((sum,n)=>sum+(template[n.stringIndex]<0 ? 3 : Math.abs(n.semitone-template[n.stringIndex])),0)
      + template.filter((f,i)=>f>=0&&!notes.some(n=>n.stringIndex===i)).length*2 : 0;
    const omitted = tones.filter(t=>!pcs.has(t[0]));
    const bass = notes.reduce((a,b)=>a.midi<b.midi?a:b);
    const score = span*1.5 + (stopped.length ? Math.min(...stopped)*.18 : 0) +
      (mod(bass.midi-pc)===0?0:2) + omitted.length*5 + distance*2 - (guitar?notes.length*.35:0);
    const description = notes.map(n=>pitchName(n.midi,root.includes("♭"))).join(" – ") +
      (omitted.length ? " · Omitted: "+omitted.map(t=>t[1]).join(", ") : "");
    result.push(makeOverlay(notes,root,tones,description,score));
  }
  visit(0,[]);
  // Preserve the literal five movable major shapes as the first choices.
  if (guitar && quality==="major") {
    const exact = template.flatMap((f,i)=>f<0?[]:[strings[i][f]]);
    result.unshift(makeOverlay(exact,root,tones,exact.map(n=>pitchName(n.midi,root.includes("♭"))).join(" – "),-100));
  }
  const seen = new Set<string>();
  return result.sort((a,b)=>a.score-b.score).filter(v=>{
    const key=v.notes.map(n=>n.id).join(",");
    if(seen.has(key)) return false;
    seen.add(key); return true;
  }).slice(0,100);
}
