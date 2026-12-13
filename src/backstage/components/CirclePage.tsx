import React,{useEffect,useState} from "react";
import {Link,useSearchParams} from "react-router-dom";
import {MODES,Mode,pc,mod,modeNotes,diatonicChords,collections,chordNotes,distinctTranspositions,circleRoots,circleRoot,displayPitch} from "./circleModel";
import CircleWheel,{colors} from "./CircleWheel";
import {circleScoreUrl} from "../../theory/links";
import "./CirclePage.css";
export default function CirclePage(){
 const [params]=useSearchParams();
 const tonic=params.get("tonic")||"";
 const [modeRoot,setModeRoot]=useState(()=>[...circleRoots,"C♯","G♭","C♭"].includes(tonic)?tonic:"");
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
 const rotate=(step:number)=>setRoot(circleRoot(mod(pc(root)+step*(order==="fifths"?7:1))));
 return <main className="circle-page">
 <header><nav><Link to="/backstage">Backstage</Link><Link to={circleScoreUrl(root,mode,view==="chord"?quality:null,modeRoot)}>Notation</Link><Link to="/backstage/fretboard">Fretboard</Link><Link to="/backstage/chordbabel">Chord Babel</Link></nav><h1>Circle of <em>fifths</em></h1><p>Explore modes, chord structures and the geometry of pitch.</p></header>
 <div className="circle-layout">
 <div className="circle-visual">
 <CircleWheel title={title} root={root} notes={notes} order={order} caption={mode} labelFor={labelFor} selectPitch={selectPitch} showDegrees={view==="mode"} geometry={view==="chord"}/>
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
