import {MODES,modeNotes,diatonicChords,chordNotes,distinctTranspositions,pc} from "./circleModel";
test("modal spelling and triads",()=>{expect(modeNotes("F","Lydian").map(n=>n.name)).toEqual(["F","G","A","B","C","D","E"]);expect(diatonicChords("C","Ionian").map(n=>n.roman)).toEqual(["I","ii","iii","IV","V","vi","vii°"]);for(const m of Object.keys(MODES) as (keyof typeof MODES)[])expect(new Set(modeNotes("C",m).map(n=>n.pc)).size).toBe(7);});
test("symmetric chord collections",()=>{expect(chordNotes("C","fully diminished seventh").map(n=>n.name)).toEqual(["C","E♭","G♭","B♭♭"]);expect(distinctTranspositions(chordNotes("C","fully diminished seventh").map(n=>n.pc))).toBe(3);expect(distinctTranspositions(chordNotes("C","augmented").map(n=>n.pc))).toBe(4);expect(pc("B♭♭")).toBe(9);});

import {circleRoots,circleRoot,displayPitch} from "./circleModel";
test("fixed circle roots and automatic spelling",()=>{expect(circleRoots).toEqual(["C","G","D","A","E","B","F♯","D♭","A♭","E♭","B♭","F"]);expect(circleRoot(10)).toBe("B♭");expect(circleRoot(9)).toBe("A");expect(displayPitch(1,"E♭")).toBe("D♭");expect(displayPitch(1,"B")).toBe("C♯");});
