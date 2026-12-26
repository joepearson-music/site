import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Portfolio, { portfolioPages } from "../../layout/Portfolio";
import { Booking, Contact } from "./Booking";
import { VerticalProgram } from "./Program";
import { CylinderCarousel } from "./CylinderCarousel";
import { Item, sections } from "./content";
import { prepareFallingMargins } from "./fallingMargins";
import SelfTitled from "./SelfTitled";
import "./newhome.css";

function BookingDialog({ item, close }: { item: Item; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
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
  return <dialog className="jp-dialog jp-dialog-booking" ref={dialog} aria-labelledby="jp-dialog-title"
    onCancel={close} onClick={e => { if (e.target === dialog.current) close(); }}>
    <div>
      <button type="button" className="jp-close" aria-label="Close" onClick={close}>
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m5 5 14 14M5 19 19 5" /></svg>
      </button>
      <Booking initial={item} />
    </div>
  </dialog>;
}

const phoneQuery = "(max-width: 767px), (pointer: coarse) and (max-height: 500px) and (max-width: 960px)";

function Preview() {
  const [phone, setPhone] = useState(() => window.matchMedia(phoneQuery).matches);
  const Program = phone ? VerticalProgram : CylinderCarousel;
  const [selected, setSelected] = useState<Item | null>(null);
  useEffect(() => {
    const query = window.matchMedia(phoneQuery);
    function update() {
      setPhone(query.matches);
      setSelected(item => item?.media.type === "film" ? null : item);
    }
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (phone) return;
    function onArrow(e: KeyboardEvent) {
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
  }, [phone]);
  return <div className="home-content nh-preview">
    <div className="nh-drops" aria-hidden="true" />
    <div className="nh-trefoil" aria-hidden="true" />
    {sections.map(section => <Program key={section.id} section={section} selected={selected} select={setSelected} />)}
    <SelfTitled />
    <Contact />
    {selected?.media.type === "booking" && <BookingDialog item={selected} close={() => setSelected(null)} />}
  </div>;
}

const preview = { ...portfolioPages[0], Content: Preview };
export default function NewHome() {
  useEffect(() => {
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    document.head.appendChild(robots);
    return () => robots.remove();
  }, []);
  return <div className="nh-shell"><Portfolio page={preview} prepareArt={prepareFallingMargins} /></div>;
}
