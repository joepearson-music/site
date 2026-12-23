import React from "react";

// A trace built from phase-shifted loops, like an XY display on a scope.
export function Wave() {
  return (
    <svg aria-hidden="true" className="jp-wave" viewBox="0 0 224 148" fill="none" stroke="currentColor">
      {Array.from({ length: 30 }, (_, i) => {
        const t = i / 29;
        return <ellipse key={i} cx={39 + t * 146} cy={74} rx={26 + t * 9}
          ry={64 - 46 * Math.sin(t * Math.PI)} transform={`rotate(${28 - t * 56} ${39 + t * 146} 74)`} />;
      })}
    </svg>
  );
}

export function Monogram() {
  return (
    <svg width="56" height="42" viewBox="0 0 58 44" aria-hidden="true" fill="currentColor">
      <path d="M3 2H26V30C26 38 21 42 13 42S0 38 0 30V24H10V30A3 3 0 0 0 16 30V11H3Z" />
      <path fillRule="evenodd" d="M29 2H43A14.5 14.5 0 0 1 43 31H39V42H29ZM39 11V22H43A5.5 5.5 0 0 0 43 11Z" />
    </svg>
  );
}

export function Arrow({ angle = 0 }: { angle?: number }) {
  return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.75" style={{ transform: "rotate(" + angle + "deg)" }}>
    <path d="M3 12h17m-7-7 7 7-7 7" />
  </svg>;
}

// Line art for the packages. No stock photography or implied event imagery.
export function Sleeve({ id }: { id: string }) {
  return (
    <svg className="jp-sleeve" aria-hidden="true" viewBox="0 0 600 400" fill="currentColor">
      {id === "machaut" ? <g transform="translate(95 62) scale(1.8)"><Wave /></g> : <>
        {id !== "keys" && <g transform={id === "both" ? "translate(402 185)" : "translate(320 205)"}>
          <circle r="203" />
          {Array.from({ length: 32 }, (_, i) =>
            <circle key={i} fill="none" stroke="var(--lp)" strokeWidth={i % 8 === 4 ? 3 : 0.8} r={68 + i * 4.1} />)}
          <circle r="62" fill="var(--lp)" /><circle r="8" />
        </g>}
        {id !== "decks" && <g transform={id === "both" ? "translate(16 20) rotate(23 90 240)" : "translate(56 48) rotate(-14 250 160)"}>
          {Array.from({ length: id === "both" ? 9 : 14 }, (_, i) =>
            <rect fill="var(--lp)" stroke="currentColor" strokeWidth="3" key={i} x={i * 34} width="34" height="280" />)}
          {Array.from({ length: id === "both" ? 8 : 13 }, (_, i) =>
            ![2, 6].includes(i % 7) && <rect key={i} x={i * 34 + 23} width="22" height="168" />)}
        </g>}
      </>}
    </svg>
  );
}
