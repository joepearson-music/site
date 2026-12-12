import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {MODES,Mode,pc,mod,modeNotes,diatonicChords,collections,chordNotes,distinctTranspositions,circleRoots,circleRoot,displayPitch} from "./circleModel";
import {noteColor} from "./FingerboardDiagram";
import "./CirclePage.css";
const point=(i:number,r:number)=>({x:250+r*Math.sin(i*Math.PI/6),y:250-r*Math.cos(i*Math.PI/6)});
const sector=(i:number,inner:number,outer:number)=>{
 const a=point(i-.5,outer),b=point(i+.5,outer),c=point(i+.5,inner),d=point(i-.5,inner);
 return `M${a.x} ${a.y} A${outer} ${outer} 0 0 1 ${b.x} ${b.y} L${c.x} ${c.y} A${inner} ${inner} 0 0 0 ${d.x} ${d.y} Z`;
};
const colors=Array.from({length:12},(_,midi)=>noteColor({midi} as Parameters<typeof noteColor>[0]));
export default function CirclePage(){
 const [root,setRoot]=useState("C"),[mode,setMode]=useState<Mode>("Ionian"),[view,setView]=useState<"mode"|"chord">("mode"),[quality,setQuality]=useState("major"),[order,setOrder]=useState<"fifths"|"chromatic">("fifths");
 useEffect(()=>{const old=document.querySelector<HTMLMetaElement>('meta[name="robots"]');const meta=old??document.createElement("meta");const previous=meta.content;if(!old){meta.name="robots";document.head.appendChild(meta);}meta.content="noindex, nofollow";return()=>{if(old)meta.content=previous;else meta.remove();};},[]);
 const notes=view==="mode"?modeNotes(root,mode):chordNotes(root,quality);
 const chords=diatonicChords(root,mode);
 const positions=Array.from({length:12},(_,i)=>({i,pc:mod(i*(order==="fifths"?7:1)),...point(i,193)}));
 const active=positions.filter(p=>notes.some(n=>n.pc===p.pc));
 const rotate=(step:number)=>setRoot(circleRoot(mod(pc(root)+step*(order==="fifths"?7:1))));
 return <main className="circle-page">
 <header><nav><Link to="/backstage">Backstage</Link><Link to="/backstage/fretboard">Fretboard</Link><Link to="/backstage/chordbabel">Chord Babel</Link></nav><h1>Circle of <em>fifths</em></h1><p>Explore modes, chord structures and the geometry of pitch.</p></header>
 <div className="circle-layout">
 <div className="circle-visual">
 <svg viewBox="0 0 500 500" aria-label={root+" "+(view==="mode"?mode:quality)+" pitch circle"}>
 {positions.map(p=>{const n=notes.find(n=>n.pc===p.pc),tonic=p.pc===pc(root),label=circleRoot(p.pc),a=point(p.i,167);
 return <g key={p.pc} role="button" tabIndex={0} aria-label={"Select "+label} aria-pressed={tonic} className="circle-node" onClick={()=>setRoot(label)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setRoot(label);}}}>
 <path className="circle-wedge" d={sector(p.i,150,239)} fill={colors[p.pc]} fillOpacity={n?1:.22} stroke="white" strokeWidth="3"/>
 <path d={sector(p.i,view==="mode"?70:125,150)} fill={colors[p.pc]} fillOpacity={n ? .45 : .09} stroke="white" strokeWidth="2" />
 {tonic&&<path d={sector(p.i,151,237)} fill="none" stroke="#241c18" strokeWidth="3" pointerEvents="none"/>}
 <text x={p.x} y={p.y+8} textAnchor="middle" fontSize="25" fontWeight={tonic?700:400} fill="#241c18" pointerEvents="none">{label}</text>
 {n&&<text x={a.x} y={a.y+4} textAnchor="middle" fontSize="12" pointerEvents="none">{n.degree}</text>}
 {view==="mode"&&<text x={point(p.i,110).x} y={point(p.i,110).y+5} textAnchor="middle" fontSize="15" pointerEvents="none">{displayPitch(mod(p.pc+9),root)}m</text>}
 </g>;})}
 {view==="chord"&&<polygon points={active.map(p=>{const a=point(p.i,125);return a.x+","+a.y;}).join(" ")} fill="#8a3027" fillOpacity=".12" stroke="#8a3027" strokeWidth="2.5" strokeLinejoin="round" pointerEvents="none"/>}
 {view==="mode"&&<><text x="250" y="244" textAnchor="middle" fontSize="40" fontFamily="Times New Roman">{root}</text><text x="250" y="270" textAnchor="middle" fontSize="17">{mode}</text></>}
 </svg>
 <div className="circle-rotate"><button onClick={()=>rotate(-1)} aria-label="Rotate counterclockwise">←</button><span>Transpose</span><button onClick={()=>rotate(1)} aria-label="Rotate clockwise">→</button></div>
 </div>
 <section className="circle-controls">
 <div className="circle-switch"><button aria-pressed={view==="mode"} onClick={()=>setView("mode")}>Modes</button><button aria-pressed={view==="chord"} onClick={()=>setView("chord")}>Geometry</button></div>
 <label>Tonic<select value={root} onChange={e=>setRoot(e.target.value)}>{circleRoots.map(r=><option key={r}>{r}</option>)}</select></label>
 {view==="mode"?<label>Mode<select value={mode} onChange={e=>setMode(e.target.value as Mode)}>{Object.keys(MODES).map(m=><option key={m}>{m}</option>)}</select></label>:<label>Chord / collection<select value={quality} onChange={e=>setQuality(e.target.value)}>{collections.map(q=><option key={q.name}>{q.name}</option>)}</select></label>}
 <div className="circle-switch"><button aria-pressed={order==="fifths"} onClick={()=>setOrder("fifths")}>Fifths</button><button aria-pressed={order==="chromatic"} onClick={()=>setOrder("chromatic")}>Chromatic</button></div>
 <h2>{root} {view==="mode"?mode:quality}</h2><div className="circle-tones">{notes.map(n=><span key={n.pc} style={{background:colors[n.pc]}}>{displayPitch(n.pc,root)}<small>{n.degree}</small></span>)}</div>
 {view==="mode"?<><h3>Diatonic triads</h3><div className="circle-chords">{chords.map(c=><button key={c.pc} onClick={()=>{setRoot(circleRoot(c.pc));setQuality(c.quality);setView("chord");}}><small>{c.roman}</small>{displayPitch(c.pc,root)}{c.quality==="minor"?"m":c.quality==="diminished"?"°":c.quality==="augmented"?"+":""}</button>)}</div><p>Choose a triad to inspect its geometry.</p></>:<p>{distinctTranspositions(notes.map(n=>n.pc))} distinct transpositions · {notes.length} pitch classes</p>}
 </section></div><footer>Modal circle inspired by <a href="https://randscullard.com/CircleOfFifths/">Rand Scullard</a>. Geometry represents pitch classes, not voicings. Note labels use simplified enharmonic spelling based on the selected tonic.</footer></main>;
}
