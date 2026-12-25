import React, { useState } from "react";
import { Item } from "./content";

export function Arrow({ angle = 0 }: { angle?: number }) {
  return <svg aria-hidden="true" width="25" height="22" viewBox="0 0 28 22" fill="none"
    stroke="currentColor" strokeWidth="1.5" style={{ transform: "rotate(" + angle + "deg)" }}>
    <path d="M1 11h25m-9-8 9 8-9 8" />
  </svg>;
}

function Keys() {
  return <g transform="translate(160 94) rotate(-11 160 86)">
    <rect width="320" height="172" fill="var(--paper)" stroke="currentColor" strokeWidth="5" />
    {Array.from({ length: 9 }, (_, i) => <g key={i} transform={"translate(" + (i + 1) * 32 + " 0)"}>
      <path d="M0 0v172" stroke="currentColor" strokeWidth="3" />
      {![2, 6].includes(i) && <rect x="-10" width="20" height="104" />}
    </g>)}
  </g>;
}

function BlockPrint({ id }: { id: string }) {
  const keys = ["keys", "teaser", "both"].includes(id);
  return <svg aria-hidden="true" className={"nh-print nh-" + id} viewBox="0 0 640 360" fill="currentColor">
    <circle cx="320" cy="180" r="142" fill="var(--carmine)" />
    {id === "workbook" || id === "score" ? <g transform="rotate(-9 320 180)" stroke="currentColor" strokeWidth="6">
      <path fill="var(--paper)" d="M222 58h196v244H222z" />
      {id === "workbook" ? <g transform="translate(110 56) scale(.66)"><Keys /></g> :
        [0, 1, 2].map(i => <g key={i} transform={`translate(250 ${100 + i * 66})`}>
          <path d="M0 0h140M0 9h140M0 18h140M0 27h140M0 36h140" strokeWidth="2" />
          <ellipse cx={35 + i * 32} cy="22" rx="9" ry="6" />
          <path d={`M${43 + i * 32} 22v-35`} />
        </g>)}
    </g> : id === "lessons" ? <g transform="translate(320 180)" fill="var(--paper)">
      <path d="M-80 110L-32-110H32L80 110Z" />
      <path d="M0 76L80-92M-52 76H52" stroke="currentColor" strokeWidth="12" />
      <circle cx="58" cy="-46" r="19" />
    </g> : id === "arranging" ? <g fill="var(--paper)">
      {[0,1,2,3].map(i => <g key={i} transform={`translate(196 ${94 + i * 50})`}>
        <rect width="248" height="4" /><rect x={(i * 49) % 130} y="10" width="112" height="22" />
      </g>)}
    </g> : id === "studio" ? <g stroke="var(--paper)" strokeWidth="12" fill="none">
      <rect x="272" y="62" width="96" height="162" rx="48" fill="var(--purple)" />
      {[105, 130, 155, 180].map(y => <path key={y} d={`M274 ${y}h28m36 0h28`} strokeWidth="7" />)}
      <path d="M244 154v21a76 76 0 0 0 152 0v-21m-76 97v43m-50 0h100" />
    </g> : keys ? <Keys /> : id !== "decks" && <g fill="var(--paper)">
      {[0,1,2,3,4].map(i => <rect key={i} x="140" y={130 + i * 25} width="360" height="3" />)}
      <g transform={id === "veni" ? "translate(268 206)" : "translate(295 231)"}>
        <ellipse rx="34" ry="23" transform="rotate(-18)" />
        <path d="M25 -6v-130h10V-6Z" />
        {id === "veni" && <path d="M25 -136l96 -23v129h-10v-99l-85 20Z M121 -30a34 23 -18 1 1 -64 15a34 23 -18 1 1 64 -15" />}
      </g>
    </g>}
    {["both", "decks"].includes(id) && <g transform={id === "both" ? "translate(383 193) scale(.73)" : "translate(320 180)"}>
      <circle r="130" />
      {Array.from({length: 20}, (_, i) => <circle key={i} fill="none" stroke="var(--paper)" strokeWidth="1" r={48 + i * 4} />)}
      <circle r="42" fill="var(--carmine)" /><circle r="7" fill="var(--paper)" />
    </g>}
  </svg>;
}

export function Artwork({ item, priority }: { item: Item; priority: boolean }) {
  const [failed, setFailed] = useState(false);
  return <span className="nh-art" aria-hidden="true">
    {item.poster && !failed
      ? <img className={"nh-" + item.id} draggable={false} alt="" src={item.poster}
        onError={() => setFailed(true)} decoding={priority ? "sync" : "async"} />
      : <BlockPrint id={item.id} />}
  </span>;
}
