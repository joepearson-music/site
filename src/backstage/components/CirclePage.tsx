import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {MODES,Mode,pc,mod,modeNotes,diatonicChords,collections,chordNotes,distinctTranspositions,circleRoots,circleRoot,displayPitch} from "./circleModel";
import {noteColor} from "./FingerboardDiagram";
import "./CirclePage.css";
const point=(i:number,r:number)=>({x:250+r*Math.sin(i*Math.PI/6),y:250-r*Math.cos(i*Math.PI/6)});
const sector=(i:number,inner:number,outer:number,highlight=false)=>{
 // Keep the three highlight edges inside the wedge so neighbors cannot cover them.
 const half=highlight ? 0.46 : 0.5;
 const a=point(i-half,outer),b=point(i+half,outer),c=point(i+half,inner),d=point(i-half,inner);
 return `M${a.x} ${a.y} A${outer} ${outer} 0 0 1 ${b.x} ${b.y} L${c.x} ${c.y} A${inner} ${inner} 0 0 0 ${d.x} ${d.y}${highlight ? "" : " Z"}`;
};
const colors=Array.from({length:12},(_,midi)=>noteColor({midi} as Parameters<typeof noteColor>[0]));
export default function CirclePage(){
 const [modeRoot,setModeRoot]=useState("");
 const [chordRoot,setChordRoot]=useState("C");
 const [mode,setMode]=useState<Mode>("Ionian"),[view,setView]=useState<"mode"|"chord">("mode"),[quality,setQuality]=useState("major"),[order,setOrder]=useState<"fifths"|"chromatic">("fifths");
 useEffect(()=>{const old=document.querySelector<HTMLMetaElement>('meta[name="robots"]');const meta=old??document.createElement("meta");const previous=meta.content;if(!old){meta.name="robots";document.head.appendChild(meta);}meta.content="noindex, nofollow";return()=>{if(old)meta.content=previous;else meta.remove();};},[]);
 const root=view==="mode"?modeRoot:chordRoot;
 const setRoot=view==="mode"?setModeRoot:setChordRoot;
 const reset=()=>{
   setModeRoot("");
   setChordRoot("C");
   setMode("Ionian");
   setQuality("major");
   setView("mode");
   setOrder("fifths");
 };
 const notes=!root?[]:view==="mode"?modeNotes(root,mode):chordNotes(root,quality);
 const chords=modeRoot?diatonicChords(modeRoot,mode):[];
 const title=root?root+" "+(view==="mode"?mode:quality):"All 12 notes";
 // Use scale and chord degrees for spelling, keeping selectable keys simple.
 const labelFor=(pitch:number)=>{
   if(!root) return circleRoot(pitch);
   const tone=notes.find(n=>n.pc===pitch);
   if(tone && tone.name.length<=2 && !(view==="chord" && quality==="chromatic")) return tone.name;
   return displayPitch(pitch,root.includes("♭")?"F":root);
 };
 const selectPitch=(pitch:number)=>{
   if(!root || pitch!==pc(root)) setRoot(circleRoot(pitch));
 };
 const positions=Array.from({length:12},(_,i)=>({i,pc:mod(i*(order==="fifths"?7:1)),...point(i,193)}));
 const active=positions.filter(p=>notes.some(n=>n.pc===p.pc));
 const rotate=(step:number)=>setRoot(circleRoot(mod(pc(root)+step*(order==="fifths"?7:1))));
 return <main className="circle-page">
 <header><nav><Link to="/backstage">Backstage</Link><Link to="/backstage/fretboard">Fretboard</Link><Link to="/backstage/chordbabel">Chord Babel</Link></nav><h1>Circle of <em>fifths</em></h1><p>Explore modes, chord structures and the geometry of pitch.</p></header>
 <div className="circle-layout">
 <div className="circle-visual">
 <svg viewBox="0 0 500 500" aria-label={title+" pitch circle"}>
 {positions.map(p=>{const n=notes.find(n=>n.pc===p.pc),tonic=!!root&&p.pc===pc(root),label=labelFor(p.pc),a=point(p.i,167);
 return <g key={p.pc} role="button" tabIndex={0} aria-label={"Select "+label} aria-pressed={tonic} className="circle-node" onClick={()=>selectPitch(p.pc)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();selectPitch(p.pc);}}}>
 <path d={sector(p.i,150,239)} fill={colors[p.pc]} fillOpacity={!root||n ? 1 : 0.035} stroke="white" strokeWidth="3" style={{transition:"fill-opacity .15s"}}/>
 <path className="circle-wedge" d={sector(p.i,153,236,true)} fill="none" stroke={tonic?"#241c18":"transparent"} strokeWidth="3" pointerEvents="none"/>
 <text x={p.x} y={p.y+8} textAnchor="middle" fontSize="25" fontWeight={tonic?700:400} fill="#241c18" pointerEvents="none">{label}</text>
 {view==="mode"&&n&&<text x={a.x} y={a.y+4} textAnchor="middle" fontSize="12" pointerEvents="none">{n.degree}</text>}
 </g>;})}
 {view==="chord"&&<polygon points={active.map(p=>{const a=point(p.i,125);return a.x+","+a.y;}).join(" ")} fill="#8a3027" fillOpacity=".12" stroke="#8a3027" strokeWidth="2.5" strokeLinejoin="round" pointerEvents="none"/>}
 {view==="mode"&&root&&<><text x="250" y="244" textAnchor="middle" fontSize="40" fontFamily="Times New Roman">{root}</text><text x="250" y="270" textAnchor="middle" fontSize="17">{mode}</text></>}
 </svg>
 {root&&<div className="circle-rotate"><button onClick={()=>rotate(-1)} aria-label="Rotate counterclockwise">←</button><span>Transpose</span><button onClick={()=>rotate(1)} aria-label="Rotate clockwise">→</button></div>}
 </div>
 <section className="circle-controls">
 <div className="circle-switch"><button aria-pressed={view==="mode"} onClick={()=>setView("mode")}>Modes</button><button aria-pressed={view==="chord"} onClick={()=>{
   if(view==="mode") setChordRoot(modeRoot||"C");
   setView("chord");
 }}>Geometry</button>
 <button type="button" aria-label="Reset circle" title="Reset circle" style={{flex:"0 0 40px",fontSize:22,lineHeight:1,padding:0}} onClick={reset}>↺</button></div>
 <label>Tonic<select value={root} onChange={e=>setRoot(e.target.value)}>{view==="mode"&&<option value="">All notes</option>}
 {circleRoots.map(r=>{
   const name=root&&pc(r)===pc(root)?root:r;
   return <option key={r} value={name}>{name}</option>;
 })}</select></label>
 {view==="mode"?<label>Mode<select value={mode} onChange={e=>setMode(e.target.value as Mode)}>{Object.keys(MODES).map(m=><option key={m}>{m}</option>)}</select></label>:<label>Chord / collection<select value={quality} onChange={e=>setQuality(e.target.value)}>{collections.map(q=><option key={q.name}>{q.name}</option>)}</select></label>}
 <div className="circle-switch"><button aria-pressed={order==="fifths"} onClick={()=>setOrder("fifths")}>Fifths</button><button aria-pressed={order==="chromatic"} onClick={()=>setOrder("chromatic")}>Chromatic</button></div>
 <h2>{title}</h2>
 {!root?<p>Choose a tonic on the circle to explore a mode.</p>:<>
 <div className="circle-tones">{notes.map(n=><span key={n.pc} style={{background:colors[n.pc]}}>{labelFor(n.pc)}<small>{n.degree}</small></span>)}</div>
 {view==="mode"?<>
   <h3>Diatonic triads</h3>
   <div className="circle-chords">{chords.map(c=>
     <button key={c.pc} aria-label={c.roman+" "+labelFor(c.pc)+" "+c.quality} onClick={()=>{
       setChordRoot(labelFor(c.pc));
       setQuality(c.quality);
       setView("chord");
     }}>
       <span style={{font:'34px/1.1 "Times New Roman", serif'}}>{c.roman}</span>
       <small>{labelFor(c.pc)}</small>
     </button>
   )}</div>
   <p>Select a triad to discover its geometry.</p>
 </>:<p>{distinctTranspositions(notes.map(n=>n.pc))} distinct transpositions · {notes.length} pitch classes</p>}
 </>}
 </section></div><footer>Modal circle inspired by <a href="https://randscullard.com/CircleOfFifths/">Rand Scullard</a>. Geometry represents pitch classes, not voicings. Note labels use simplified enharmonic spelling based on the selected tonic.</footer></main>;
}
