import { qualities, roots } from "./chordBabelModel";
import { FINGERBOARDS, INSTRUMENTS } from "./fingerboardModel";
import { chordOverlays, scaleOverlays, rootPC, cagedTemplate, SHAPES, SCALES } from "./fingerboardHarmony";

test("all three scales span exactly two octaves for every root and instrument", () => {
  for (const instrument of FINGERBOARDS) for (const root of roots) {
    for (const shape of instrument.fretted ? SHAPES : ["C"] as const) {
      for (const [name,tones] of Object.entries(SCALES)) {
        const candidates = scaleOverlays(instrument,root,name,shape);
        expect(candidates.length).toBeGreaterThan(0);
        const expected = [...tones.map(t=>t[0]),...tones.map(t=>t[0]+12),24];
        for (const {notes,labels} of candidates) {
          expect(notes.map(n=>n.midi-notes[0].midi)).toEqual(expected);
          expect(notes[0].midi%12).toBe(rootPC(root));
          expect(notes.filter(n=>labels.get(n.id)===root)).toHaveLength(3);
          expect(notes.every((n,i)=>i===0||n.stringIndex>=notes[i-1].stringIndex)).toBe(true);
        }
      }
    }
  }
});

test("all Babel qualities have voicing candidates for all roots and CAGED regions", () => {
  for (const instrument of FINGERBOARDS) for (const root of roots) {
    for (const shape of instrument.fretted ? SHAPES : ["C"] as const) {
      for (const quality of qualities) {
        const candidates = chordOverlays(instrument,root,quality.name,shape);
        expect(candidates.length).toBeGreaterThan(0);
        const {notes,labels} = candidates[0];
        expect(new Set(notes.map(n=>n.stringIndex)).size).toBe(notes.length);
        if (!instrument.fretted) expect(notes).toHaveLength(4);
        const pcs = notes.map(n=>(n.midi-rootPC(root)+12)%12);
        expect(pcs).toContain(0);
        expect(pcs.every(pc=>quality.tones.some(t=>t[0]===pc))).toBe(true);
        expect(notes.every(n=>labels.has(n.id))).toBe(true);
        if (quality.name==="altered dominant") {
          expect(pcs).toContain(4);
          expect(pcs).toContain(10);
          expect(pcs.some(pc=>[1,3,6,8].includes(pc))).toBe(true);
        }
      }
    }
  }
}, 30000);

test("major CAGED shapes retain their exact transposed fret patterns", () => {
  for (const root of roots) for (const shape of SHAPES) {
    const best = chordOverlays(INSTRUMENTS.guitar,root,"major",shape)[0];
    expect(best.notes.map(n=>n.semitone)).toEqual(cagedTemplate(root,shape).filter(f=>f>=0));
  }
  expect(cagedTemplate("C","E")).toEqual([8,10,10,9,8,8]);
});

test("extended bowed chords omit optional tones, not defining extensions", () => {
  const best = chordOverlays(INSTRUMENTS.violin,"C","minor eleventh","C")[0];
  expect(Array.from(best.labels.values()).sort()).toEqual(["C","♭3","♭7","11"].sort());
  const diminished = chordOverlays(INSTRUMENTS.cello,"C","fully diminished seventh","C")[0];
  expect(Array.from(diminished.labels.values()).sort()).toEqual(["C","♭3","♭5","♭♭7"].sort());
});
