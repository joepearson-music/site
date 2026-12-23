import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Portfolio, { portfolioPages } from "../../layout/Portfolio";
import { Arrow } from "./Art";
import { Booking, Contact, Details } from "./Booking";
import { ConvexCarousel } from "./ConvexCarousel";
import { Item, packages, sections } from "./content";
import SelfTitled from "./SelfTitled";
import "./newhome.css";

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

function Preview() {
  const [selected, setSelected] = useState<Item | null>(null);
  useEffect(() => {
    function onArrow(e: KeyboardEvent) {
      // Focused controls handle their own keys. Leave dialogs and players alone.
      if (e.target !== document.body || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey ||
          (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
      let distance = Infinity;
      let nearest: Element | undefined;
      for (const stage of Array.from(document.querySelectorAll(".nh-preview .nh-stage"))) {
        const rect = stage.getBoundingClientRect();
        if (rect.bottom <= 0 || rect.top >= window.innerHeight) continue;
        const score = Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
        if (score < distance) {
          distance = score;
          nearest = stage;
        }
      }
      const side = e.key === "ArrowLeft" ? "first" : "last";
      const button = nearest?.closest(".nh-section")?.querySelector<HTMLButtonElement>(
        ".nh-controls button:" + side + "-of-type"
      );
      if (button) {
        e.preventDefault();
        button.click();
      }
    }
    window.addEventListener("keydown", onArrow);
    return () => window.removeEventListener("keydown", onArrow);
  }, []);
  return <div className="home-content nh-preview">
    <div className="home-film-heading">
      <h1>Joe Pearson</h1>
      <p>Live piano for cocktail hour. DJ for the dance floor.{" "}
        <button className="nh-link" onClick={() => setSelected(packages[3])}>Check my date</button>
      </p>
    </div>
    {sections.map(section => <ConvexCarousel key={section.id} section={section} open={setSelected} />)}
    <Details />
    <SelfTitled />
    <Contact />
    {selected && <Viewer item={selected} close={() => setSelected(null)} />}
  </div>;
}

// Use the public homepage recipe, type scale, navigation, grid and margin renderer.
const preview = { ...portfolioPages[0], Content: Preview };
export default function NewHome() {
  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);
  return <div className="nh-shell"><Portfolio page={preview} /></div>;
}
