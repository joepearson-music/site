import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FINGERBOARDS, fingerboardPath, FingerboardNote, getFingerboardNotes, InstrumentConfiguration, midiToFrequency, pitchName,
} from "./fingerboardModel";
import { qualities, roots } from "./chordBabelModel";
import { chordOverlays, scaleOverlays, SCALES, NOTES_PER_STRING, NotesPerString, scaleOctaves } from "./fingerboardHarmony";
import { useFingerboardAudio } from "./useFingerboardAudio";
import FingerboardDiagram, { noteColor } from "./FingerboardDiagram";
import "./BackstageFingerboardPage.css";
import {fingerboardScoreUrl} from "../../theory/links";

type Mode = "Normal" | "Octaves" | "Chord" | "Scale";
type Settings = { mode: Mode; root: string; chord: string; scale: string; count: NotesPerString; flats: boolean };
const modes: Mode[] = ["Normal","Octaves","Chord","Scale"];

export default function BackstageFingerboardPage() {
  const [params] = useSearchParams();
  const instrument = FINGERBOARDS.find(i => i.id === params.get("instrument")) ?? FINGERBOARDS[3];
  const [settings,setSettings] = useState<Settings>({mode:"Normal",root:"C",chord:"major",scale:"major",count:4,flats:params.get("flats")==="1"});
  function update(patch: Partial<Settings>) { setSettings(prev=>({...prev,...patch})); }
  useEffect(() => {
    const existing = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const meta = existing ?? document.createElement("meta");
    if (!existing) { meta.name = "robots"; document.head.appendChild(meta); }
    const previous = meta.content;
    meta.content = "noindex, nofollow";
    return () => {
      if (existing) meta.content = previous;
      else meta.remove();
    };
  }, []);
  return <InstrumentBoard key={instrument.id} instrument={instrument} settings={settings} update={update} />;
}

function InstrumentBoard({instrument,settings,update}: {instrument:InstrumentConfiguration;settings:Settings;update:(patch:Partial<Settings>)=>void}) {
  const {mode,root,chord,scale,count,flats} = settings;
  const overlays = useMemo(()=>mode==="Chord"?chordOverlays(instrument,root,chord):
    mode==="Scale"?scaleOverlays(instrument,root,scale,count):[],[instrument,mode,root,chord,scale,count]);
  const overlayMode = mode==="Chord" || mode==="Scale";
  const variantKey = [mode,root,chord,scale,count].join("|");
  const [variant,setVariant] = useState({key:"",index:0});
  const index = variant.key===variantKey ? Math.min(variant.index,Math.max(0,overlays.length-1)) : 0;
  const overlay = overlays[index];
  const maxStep = Math.max(instrument.semitones,...(overlay?.notes.map(n=>n.semitone) ?? []));
  const strings = useMemo(()=>getFingerboardNotes({...instrument,semitones:maxStep}),[instrument,maxStep]);
  const [params]=useSearchParams();
  const defaultNote = strings.flat().find(n=>n.midi===Number(params.get("note"))) ?? strings.find(([open])=>open.label==="A")?.[0] ?? strings[0][0];
  const [selection,setSelection] = useState<FingerboardNote>(defaultNote);
  const selected = strings[selection.stringIndex]?.[selection.semitone] ?? defaultNote;
  const { sounding, audioError, playNote } = useFingerboardAudio();
  function play(note:FingerboardNote) { setSelection(note); playNote(note.midi,note.id); }
  const name = pitchName(selected.midi,flats);
  const hz = Number(midiToFrequency(selected.midi).toFixed(2));
  const string = instrument.fretted ? pitchName(selected.midi-selected.semitone,flats) : selected.stringName;
  return (
    <div className={`violin-page unified-board${instrument.fretted?" guitar-page":""}`}>
      <header className="violin-intro">
        <nav className="violin-links" aria-label="Fingerboards">
          <Link to="/theory/instruments" className="violin-back">Keyboard</Link>
          <Link className="violin-back" to={fingerboardScoreUrl(instrument.id,mode,root,scale,chord,flats,selected,overlay?.notes)}>Send to theory</Link>
          {FINGERBOARDS.map(other=><Link key={other.id} to={fingerboardPath(other)} className="violin-back" aria-current={other.id===instrument.id?"page":undefined}>{other.name}</Link>)}
        </nav>
        <h1>{instrument.name} <em>{instrument.fretted?"fretboard":"fingerboard"}</em></h1>
        <p>Play a note to hear it. Matching colors show the same note across octaves.</p>
      </header>
      <div className="violin-readout">
        <div className="violin-pitch" role="status" aria-atomic="true">
          <strong style={{backgroundColor:noteColor(selected)}}>{name}</strong>
          <div>
            <div className="violin-frequency">{hz} Hz</div>
            <div className="violin-position">{selected.semitone===0?`Open ${string} string`:
              instrument.fretted?`${string} string · Fret ${selected.semitone}`:
              `${string} string · ${selected.semitone} semitone${selected.semitone===1?"":"s"}`}</div>
          </div>
        </div>
        <button className="violin-replay" type="button" aria-label={`Play ${name} again`} onClick={()=>play(selected)}>
          <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M6 4.7a1 1 0 0 1 1.5-.86l12 7.3a1 1 0 0 1 0 1.72l-12 7.3a1 1 0 0 1-1.5-.86Z" /></svg>
        </button>
        {audioError && <p className="violin-error" role="alert">{audioError}</p>}
      </div>
      <div className="harmony-controls">
        <div className="violin-spelling" role="group" aria-label="Overlay mode">
          {modes.map(m=><button key={m} type="button" aria-pressed={mode===m} onClick={()=>update({mode:m})}>{m}</button>)}
        </div>
        {overlayMode && <>
          <label>Root <select value={root} onChange={e=>update({root:e.target.value})}>{roots.map(r=><option key={r}>{r}</option>)}</select></label>
          {mode==="Chord" ? <label>Chord <select value={chord} onChange={e=>update({chord:e.target.value})}>{qualities.map(q=><option key={q.name} value={q.name}>{q.name}</option>)}</select></label> :
            <label>Scale <select value={scale} onChange={e=>update({scale:e.target.value})}>{Object.keys(SCALES).map(s=><option key={s}>{s}</option>)}</select></label>}
          {mode==="Scale" && <label>Notes per string <select value={count} onChange={e=>update({count:Number(e.target.value) as NotesPerString})}>{NOTES_PER_STRING.map(n=><option key={n}>{n}</option>)}</select></label>}
          <div className="harmony-variant">
            <button type="button" aria-label="Previous voicing or route" disabled={index===0} onClick={()=>setVariant({key:variantKey,index:index-1})}>‹</button>
            <span>{mode==="Chord"?"Voicing":"Route"} {overlays.length?index+1:0} / {overlays.length}</span>
            <button type="button" aria-label="Next voicing or route" disabled={index+1>=overlays.length} onClick={()=>setVariant({key:variantKey,index:index+1})}>›</button>
          </div>
          <p className="harmony-description" aria-live="polite">{overlay?overlay.description:"No route in the available range. Try another notes-per-string count or root."}
            {mode==="Scale" ? (scaleOctaves(instrument,count)===2?" · Two octaves":" · One octave (string-count limit)")+(scale==="melodic minor"?" · Ascending form":"") : instrument.fretted ? " · Low to high positions" : " · Four strings · Roll or break chord"}
            {" · Fingering candidates, not verified fingerings"}</p>
        </>}
      </div>
      <FingerboardDiagram name={instrument.name} strings={strings} selected={selected} sounding={sounding} flats={flats}
        highlight={mode==="Octaves"} fretted={instrument.fretted} overlay={overlayMode?(overlay?.labels ?? new Map()):undefined} root={root} onPlay={play} />
      <div className="violin-settings">
        <div className="violin-setting">
          <span>Accidentals</span>
          <div className="violin-spelling" role="group" aria-label="Accidentals">
            <button type="button" aria-pressed={!flats} onClick={()=>update({flats:false})}><b aria-hidden="true">♯</b> Sharps</button>
            <button type="button" aria-pressed={flats} onClick={()=>update({flats:true})}><b aria-hidden="true">♭</b> Flats</button>
          </div>
        </div>
        <p className="violin-tuning"><svg width="28" height="16" viewBox="0 0 28 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M1 8C5 8 4 1 8 1S11 15 16 15 20 1 24 1Q26 1 27 8" /></svg>Sine wave <span>·</span> A4 = 440 Hz</p>
      </div>
    </div>
  );
}
