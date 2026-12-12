import { qualities } from "./chordBabelModel";
export const MODES = {
  Lydian:[0,2,4,6,7,9,11], Ionian:[0,2,4,5,7,9,11], Mixolydian:[0,2,4,5,7,9,10],
  Dorian:[0,2,3,5,7,9,10], Aeolian:[0,2,3,5,7,8,10], Phrygian:[0,1,3,5,7,8,10], Locrian:[0,1,3,5,6,8,10],
} as const;
export type Mode = keyof typeof MODES;
export const mod = (n:number)=>(n%12+12)%12;
const letters=["C","D","E","F","G","A","B"];
const natural=[0,2,4,5,7,9,11];
export function pc(name:string){return mod(natural[letters.indexOf(name[0])]+Array.from(name.slice(1)).reduce((s,c)=>s+(c==="♯"?1:c==="♭"?-1:0),0));}
export function spell(root:string,interval:number,degree:number){
 const letter=(letters.indexOf(root[0])+degree-1)%7;
 const diff=mod(pc(root)+interval-natural[letter]+6)-6;
 return letters[letter]+(diff<0?"♭".repeat(-diff):"♯".repeat(diff));
}
export const degrees=["1","2","3","4","5","6","7"];
export function modeNotes(root:string,mode:Mode){
 return MODES[mode].map((interval,i)=>({pc:mod(pc(root)+interval),name:spell(root,interval,i+1),degree:degrees[i]}));
}
export function diatonicChords(root:string,mode:Mode){
 const notes=modeNotes(root,mode);
 return notes.map((n,i)=>{
 const third=mod(notes[(i+2)%7].pc-n.pc),fifth=mod(notes[(i+4)%7].pc-n.pc);
 const quality=third===4?(fifth===8?"augmented":"major"):(fifth===6?"diminished":"minor");
 const roman=["I","II","III","IV","V","VI","VII"][i];
 return {...n,quality,roman:(third===3?roman.toLowerCase():roman)+(quality==="diminished"?"°":quality==="augmented"?"+":"")};
 });
}
export const collections=[...qualities,{name:"whole tone",symbol:"",tones:[[0,"R"],[2,"2"],[4,"3"],[6,"♯4"],[8,"♯5"],[10,"♭7"]] as const},{name:"tritone",symbol:"",tones:[[0,"R"],[6,"♯4"]] as const},{name:"chromatic",symbol:"",tones:Array.from({length:12},(_,i)=>[i,String(i)] as const)}];
export function chordNotes(root:string,name:string){
 const q=collections.find(q=>q.name===name)!;
 return q.tones.map(([interval,degree])=>({pc:mod(pc(root)+interval),name:degree==="R"?root:name==="chromatic"?["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"][mod(pc(root)+interval)]:spell(root,interval,Number(degree.replace(/[^0-9]/g,""))),degree:degree==="R"?"1":degree}));
}
export function distinctTranspositions(pitches:number[]){
 return new Set(Array.from({length:12},(_,i)=>pitches.map(p=>mod(p+i)).sort((a,b)=>a-b).join(","))).size;
}

export const circleRoots=["C","G","D","A","E","B","F♯","D♭","A♭","E♭","B♭","F"];
export function circleRoot(pitch:number){return circleRoots[mod(pitch*7)];}
export function flatSide(root:string){return circleRoots.indexOf(root)>=7;}
export function displayPitch(pitch:number,root:string){
 return (flatSide(root)?["C","D♭","D","E♭","E","F","G♭","G","A♭","A","B♭","B"]:["C","C♯","D","D♯","E","F","F♯","G","G♯","A","A♯","B"])[mod(pitch)];
}
