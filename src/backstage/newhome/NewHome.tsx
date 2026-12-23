import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Item, packages, photo, Section, sections } from "./content";
import { Arrow, Monogram, Sleeve, Wave } from "./Art";
import { Booking, Contact, Details } from "./Booking";
import { offset, useCylinder, wrap } from "./cylinder";
import { useGenie } from "./genie";
import "./newhome.css";

type Open = (item: Item) => void;
type DeckProps = { section: Section; open: Open };
type Mode = "cylinder" | "genie" | "stack";
const number = (n: number) => String(n).padStart(2, "0");

function useMode(): Mode {
  function mode(): Mode {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "stack";
    return window.matchMedia("(max-width: 760px), (max-height: 500px) and (pointer: coarse)").matches
      ? "genie" : "cylinder";
  }
  const [value, set] = useState(mode);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => set(mode());
    reduced.addEventListener("change", update);
    window.addEventListener("resize", update);
    return () => {
      reduced.removeEventListener("change", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return value;
}

function Face({ item, onClick, active = true, album, lead = false }: {
  item: Item; onClick: () => void; active?: boolean; album?: number; lead?: boolean;
}) {
  const { title, caption, media, id } = item;
  const [failed, setFailed] = useState(false);
  const film = media.type === "film";
  const action = film ? "Play " : media.type === "booking" ? "Check my date for " : "Details for ";
  return <button type="button" className={"jp-face jp-" + id + (film && !media.youtube ? " jp-track" : "")}
    data-active={active} aria-label={(active ? action : "Show ") + title + ", " + caption}
    aria-haspopup={active ? "dialog" : undefined} tabIndex={active ? 0 : -1} onClick={onClick}>
    {film && !failed ? <img src={media.poster} alt="" draggable={false} decoding="async"
      loading={lead ? "eager" : "lazy"} onError={() => setFailed(true)} /> :
      <Sleeve id={film ? "machaut" : id} />}
    <span className="jp-caption">
      <span>
        <strong>{title}</strong>
        <span className="jp-note">{album && (album <= 7 ? "Side A · " : "Side B · ")}{caption}</span>
      </span>
      <span className="jp-action">
        {film && <span className="jp-time">{media.duration}</span>}
        <span className="jp-go">{film ?
          <svg width="28" height="28" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M6 3.8Q6 2.5 7.3 3.2L21 11.1Q22.4 12 21 12.9L7.3 20.8Q6 21.5 6 20.2Z" /></svg>
          : <Arrow angle={-45} />}</span>
      </span>
    </span>
  </button>;
}

function Heading({ section, index = 0, turn, vertical = false }: {
  section: Section; index?: number; turn?: (delta: number) => void; vertical?: boolean;
}) {
  return <div className="jp-heading jp-margin">
    <h2 id={section.id + "-title"}>{section.title}</h2>
    {section.id === "album" && <a className="jp-album-link" href="/selftitled">Self Titled <Arrow angle={-45} /></a>}
    {turn && <div className="jp-controls">
      <span className="jp-count" aria-live="polite" aria-atomic="true">
        <span className="jp-sr">{section.items[index].title} </span>
        <b>{number(index + 1)}</b> / {number(section.items.length)}
      </span>
      {[-1, 1].map(dir => <button key={dir} type="button"
        aria-label={(dir === 1 ? "Next " : "Previous ") + section.title} onClick={() => turn(dir)}>
        <Arrow angle={(dir === 1 ? 0 : 180) + (vertical ? 90 : 0)} />
      </button>)}
    </div>}
  </div>;
}

function Cylinder({ section, open }: DeckProps) {
  const { items, id } = section;
  const { stage, index, rotate } = useCylinder(items.length);
  useEffect(() => {
    function arrow(e: KeyboardEvent) {
      if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey || !["ArrowLeft", "ArrowRight"].includes(e.key)
          || document.querySelector(".jp-dialog[open]")) return;
      const node = stage.current!;
      const focused = document.activeElement?.closest(".jp-deck");
      const bounds = node.getBoundingClientRect();
      if (bounds.top >= window.innerHeight || bounds.bottom <= 0) return;
      // A previously clicked button may still have focus after scrolling away.
      const focusedBox = focused?.querySelector(".jp-cylinder")?.getBoundingClientRect();
      if (focusedBox && focusedBox.top < window.innerHeight && focusedBox.bottom > 0) {
        if (focused !== node.parentElement) return;
      } else {
        const score = (rect: DOMRect) => Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
        if (Array.from(document.querySelectorAll(".jp-cylinder")).some(other =>
          score(other.getBoundingClientRect()) < score(bounds))) return;
      }
      e.preventDefault();
      rotate.current(e.key === "ArrowLeft" ? -1 : 1);
    }
    window.addEventListener("keydown", arrow);
    return () => window.removeEventListener("keydown", arrow);
  }, [stage, rotate]);
  return <section className="jp-deck" id={id} aria-labelledby={id + "-title"} aria-roledescription="carousel">
    <Heading section={section} index={index} turn={dir => rotate.current(dir)} />
    <div className="jp-cylinder" ref={stage}>
      {items.map((item, i) => <Face key={item.id} item={item} lead={id === "conducting" && i === 0}
        active={i === index} album={id === "album" ? i + 1 : undefined}
        onClick={() => i === index ? open(item) : rotate.current(offset(i - index, items.length))} />)}
    </div>
    {id === "conducting" && index === 0 && photo.label && <small className="jp-placeholder">{photo.label}</small>}
  </section>;
}

function VerticalFaces({ section, open }: DeckProps) {
  return <>{section.items.map((item, i) =>
    <div key={item.id} className="jp-frame">
      <Face item={item} album={section.id === "album" ? i + 1 : undefined}
        lead={section.id === "conducting" && i === 0} onClick={() => open(item)} />
      {section.id === "conducting" && !i && photo.label && <small className="jp-placeholder">{photo.label}</small>}
    </div>
  )}</>;
}

function Genie(props: DeckProps) {
  const { section } = props;
  const { stage, index } = useGenie();
  function turn(dir: number) {
    const i = wrap(index + dir, section.items.length);
    stage.current!.children[i].scrollIntoView({ behavior: "smooth", block: "center" });
  }
  return <section className="jp-deck" id={section.id} aria-labelledby={section.id + "-title"}>
    <Heading section={section} index={index} turn={turn} vertical />
    <div ref={stage}><VerticalFaces {...props} /></div>
  </section>;
}

function Stack(props: DeckProps) {
  return <section className="jp-deck" id={props.section.id} aria-labelledby={props.section.id + "-title"}>
    <Heading section={props.section} />
    <VerticalFaces {...props} />
  </section>;
}

function Viewer({ item, close }: { item: Item; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { media, title, caption, link } = item;
  useLayoutEffect(() => {
    const node = dialog.current!;
    const overflow = document.body.style.overflow;
    const active = document.activeElement;
    node.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      if (active instanceof HTMLElement) active.focus({ preventScroll: true });
    };
  }, []);
  return <dialog className={"jp-dialog jp-dialog-" + media.type} ref={dialog} aria-labelledby="jp-dialog-title"
    onCancel={close} onClick={e => { if (e.target === dialog.current) close(); }}>
    <div>
      <button type="button" className="jp-close" aria-label="Close" onClick={close}>
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m5 5 14 14M5 19 19 5" /></svg>
      </button>
      {media.type === "booking" ? <Booking initial={item} /> : <>
        <h2 id="jp-dialog-title">{title}</h2>
        <p>{caption}</p>
        {media.type === "film" ? <>
          {media.youtube ? <iframe src={"https://www.youtube-nocookie.com/embed/" + media.youtube + "?autoplay=1"}
            title={title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
            : <video controls autoPlay playsInline aria-label={title} src={link} />}
          <a href={link} target="_blank" rel="noopener noreferrer">
            {media.youtube ? "Watch on YouTube" : "Open video"} <Arrow angle={-45} />
          </a>
        </> : <a href={link}>Ask about the recording <Arrow angle={-45} /></a>}
      </>}
    </div>
  </dialog>;
}

export default function NewHome() {
  const mode = useMode();
  const Deck = mode === "cylinder" ? Cylinder : mode === "genie" ? Genie : Stack;
  const [selected, open] = useState<Item | null>(null);
  useEffect(() => {
    const previousTitle = document.title;
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.appendChild(robots);
    document.title = "Joe Pearson — Pianist, DJ & conductor";
    const hash = window.location.hash.slice(1);
    if (hash) document.getElementById(hash)?.scrollIntoView();
    return () => { robots.remove(); document.title = previousTitle; };
  }, []);
  return <div id="jp-top" className={"jp-home jp-" + mode + "-mode"}>
    <header className="jp-header jp-margin">
      <a href="#jp-top" aria-label="Joe Pearson home" className="jp-mark"><Monogram /></a>
      <nav aria-label="Music">
        {sections.slice(0, 3).map(s => <a key={s.id} href={"#" + s.id}>{s.title}</a>)}
      </nav>
      <button type="button" className="jp-primary" onClick={() => open(packages[0])}>Check my date <Arrow angle={-45} /></button>
    </header>
    <main>
      <div className="jp-intro jp-margin">
        <h1>Joe Pearson</h1>
        <Wave />
        <div>
          <p>Live piano for cocktail hour.<br />DJ for the dance floor.</p>
          <a href="#booking">PA &amp; NY · View packages <Arrow angle={90} /></a>
        </div>
      </div>
      {sections.map(s => <Deck key={s.id} section={s} open={open} />)}
      <Details />
    </main>
    <footer className="jp-margin">
      <a href="#jp-top" aria-label="Back to top" className="jp-mark"><Monogram /></a>
      <Contact />
      <a href="#jp-top">Back to top <Arrow angle={-90} /></a>
    </footer>
    {selected && <Viewer item={selected} close={() => open(null)} />}
  </div>;
}
