import { qualities, roots } from "./chordBabelModel";
import { FINGERBOARDS, INSTRUMENTS } from "./fingerboardModel";
import { chordOverlays, scaleOverlays, rootPC, neckPosition, NOTES_PER_STRING, scaleOctaves, SCALES } from "./fingerboardHarmony";
test("scale routes respect exact string counts except the final string",()=>{
 for(const instrument of FINGERBOARDS) for(const root of roots) for(const count of NOTES_PER_STRING) for(const [name,tones] of Object.entries(SCALES)){
  const octaves=scaleOctaves(instrument,count);
  const expected=[...Array.from({length:octaves},(_,o)=>tones.map(t=>t[0]+12*o)).flat(),12*octaves];
  const routes=scaleOverlays(instrument,root,name,count);
  expect(routes.length).toBeGreaterThan(0);
  for(const {notes} of routes){
   expect(notes.map(n=>n.midi-notes[0].midi)).toEqual(expected);
   expect(notes[0].midi%12).toBe(rootPC(root));
   expect(notes.every((n,i)=>n.stringIndex===notes[0].stringIndex+Math.floor(i/count))).toBe(true);
  }
 }
});
test("all Babel qualities have ascending neck positions",()=>{
 for(const instrument of FINGERBOARDS) for(const root of roots) for(const quality of qualities){
  const candidates=chordOverlays(instrument,root,quality.name);
  expect(candidates.length).toBeGreaterThan(0);
  const positions=candidates.map(v=>neckPosition(v.notes));
  expect(positions).toEqual([...positions].sort((a,b)=>a-b));
  for(const {notes} of candidates){
   const pcs=notes.map(n=>(n.midi-rootPC(root)+12)%12);
   expect(pcs).toContain(0);
   expect(pcs.every(pc=>quality.tones.some(t=>t[0]===pc))).toBe(true);
   expect(new Set(notes.map(n=>n.stringIndex)).size).toBe(notes.length);
  }
 }
},30000);
test("Am11 includes low and high positions with defining tones",()=>{
 const candidates=chordOverlays(INSTRUMENTS.guitar,"A","minor eleventh");
 expect(neckPosition(candidates[0].notes)).toBeLessThan(5);
 expect(neckPosition(candidates[candidates.length-1].notes)).toBeGreaterThan(10);
 for(const {labels} of candidates) expect(Array.from(labels.values())).toEqual(expect.arrayContaining(["A","♭3","♭7","11"]));
});
