import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {roots} from "./chordBabelModel";
import {MODES,Mode,pc,mod,modeNotes,diatonicChords,collections,chordNotes,distinctTranspositions} from "./circleModel";
import {pitchClass} from "./fingerboardModel";
import {noteColor} from "./FingerboardDiagram";
import "./CirclePage.css";
const point=(i:number,r:number)=>({x:250+r*Math.sin(i*Math.PI/6),y:250-r*Math.cos(i*Math.PI/6)});
const colors=Array.from({length:12},(_,midi)=>noteColor({midi} as Parameters<typeof noteColor>[0]));
export default function CirclePage(){
 const [root,setRoot]=useState("C"),[mode,setMode]=useState<Mode>("Ionian"),[view,setView]=useState<"mode"|"chord">("mode"),[quality,setQuality]=useState("major"),[order,setOrder]=useState<"fifths"|"chromatic">("fifths"),[flats,setFlats]=useState(false);
 useEffect(()=>{const old=document.querySelector<HTMLMetaElement>('meta[name="robots"]');const meta=old??document.createElement("meta");const previous=meta.content;if(!old){meta.name="robots";document.head.appendChild(meta);}meta.content="noindex, nofollow";return()=>{if(old)meta.content=previous;else meta.remove();};},[]);
 const notes=view==="mode"?modeNotes(root,mode):chordNotes(root,quality);
 const chords=diatonicChords(root,mode);
 const positions=Array.from({length:12},(_,i)=>({i,pc:mod(i*(order==="fifths"?7:1)),...point(i,193)}));
 const active=positions.filter(p=>notes.some(n=>n.pc===p.pc));
 const polygon=active.map(p=>{const a=point(p.i,150);return a.x+","+a.y;}).join(" ");
 const rotate=(step:number)=>setRoot(pitchClass(mod(pc(root)+step*(order==="fifths"?7:1)),flats));
 return <main className="circle-page">
 <header><nav><Link to="/backstage">Backstage</Link><Link to="/backstage/fretboard">Fretboard</Link><Link to="/backstage/chordbabel">Chord Babel</Link></nav><h1>Circle of <em>fifths</em></h1><p>Explore modes, chord structures and the geometry of pitch.</p></header>
 <div className="circle-layout">
 <div className="circle-visual">
 <svg viewBox="0 0 500 500" aria-label={root+" "+(view==="mode"?mode:quality)+" pitch circle"}>
 <circle cx="250" cy="250" r="224" fill="none" stroke="#e4ded8"/>
 <circle cx="250" cy="250" r="150" fill="none" stroke="#e4ded8"/>
 {view==="mode"&&active.map(p=>{const a=point(p.i-.5,150),b=point(p.i+.5,150);return <path key={p.pc} d={`M250 250 L${a.x} ${a.y} A150 150 0 0 1 ${b.x} ${b.y} Z`} fill={colors[p.pc]} opacity=".23"/>;})}
 {view==="chord"&&<polygon points={polygon} fill="#8a3027" fillOpacity=".09" stroke="#8a3027" strokeWidth="2.5" strokeLinejoin="round"/>}
 {positions.map(p=>{const n=notes.find(n=>n.pc===p.pc),tonic=p.pc===pc(root),a=point(p.i,150),label=n?.name??pitchClass(p.pc,flats);return <g key={p.pc}>
 {n&&<><circle cx={a.x} cy={a.y} r="5" fill={colors[p.pc]} stroke="#241c18"/><text x={point(p.i,121).x} y={point(p.i,121).y+5} textAnchor="middle" fontSize="15">{n.degree}</text></>}
 <g role="button" tabIndex={0} aria-label={"Select "+label} aria-pressed={tonic} className="circle-node" onClick={()=>setRoot(label)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setRoot(label);}}}>
 <circle cx={p.x} cy={p.y} r="27" fill={n?colors[p.pc]:"#f5f2ef"} stroke={tonic?"#241c18":"#e4ded8"} strokeWidth={tonic?3:1}/>
 <text x={p.x} y={p.y+6} textAnchor="middle" fontSize="19" fill="#241c18">{label}</text></g></g>;})}
 {view==="mode"&&<><text x="250" y="244" textAnchor="middle" fontSize="40" fontFamily="Times New Roman">{root}</text><text x="250" y="270" textAnchor="middle" fontSize="17">{mode}</text></>}
 </svg>
 <div className="circle-rotate"><button onClick={()=>rotate(-1)} aria-label="Rotate counterclockwise">←</button><span>Transpose</span><button onClick={()=>rotate(1)} aria-label="Rotate clockwise">→</button></div>
 </div>
 <section className="circle-controls">
 <div className="circle-switch"><button aria-pressed={view==="mode"} onClick={()=>setView("mode")}>Modes</button><button aria-pressed={view==="chord"} onClick={()=>setView("chord")}>Geometry</button></div>
 <label>Tonic<select value={root} onChange={e=>setRoot(e.target.value)}>{Array.from(new Set([...roots,root])).map(r=><option key={r}>{r}</option>)}</select></label>
 {view==="mode"?<label>Mode<select value={mode} onChange={e=>setMode(e.target.value as Mode)}>{Object.keys(MODES).map(m=><option key={m}>{m}</option>)}</select></label>:<label>Chord / collection<select value={quality} onChange={e=>setQuality(e.target.value)}>{collections.map(q=><option key={q.name}>{q.name}</option>)}</select></label>}
 <div className="circle-switch"><button aria-pressed={order==="fifths"} onClick={()=>setOrder("fifths")}>Fifths</button><button aria-pressed={order==="chromatic"} onClick={()=>setOrder("chromatic")}>Chromatic</button></div>
 <div className="circle-switch"><button aria-pressed={!flats} onClick={()=>setFlats(false)}>♯ Sharps</button><button aria-pressed={flats} onClick={()=>setFlats(true)}>♭ Flats</button></div>
 <h2>{root} {view==="mode"?mode:quality}</h2><div className="circle-tones">{notes.map(n=><span key={n.pc} style={{background:colors[n.pc]}}>{n.name}<small>{n.degree}</small></span>)}</div>
 {view==="mode"?<><h3>Diatonic triads</h3><div className="circle-chords">{chords.map(c=><button key={c.pc} onClick={()=>{setRoot(c.name);setQuality(c.quality);setView("chord");}}><small>{c.roman}</small>{c.name}{c.quality==="minor"?"m":c.quality==="diminished"?"°":c.quality==="augmented"?"+":""}</button>)}</div><p>Choose a triad to inspect its geometry.</p></>:<p>{distinctTranspositions(notes.map(n=>n.pc))} distinct transpositions · {notes.length} pitch classes</p>}
 </section></div><footer>Modal circle inspired by <a href="https://randscullard.com/CircleOfFifths/">Rand Scullard</a>. Geometry represents pitch classes, not voicings.</footer></main>;
}
