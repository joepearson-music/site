import React, { useLayoutEffect, useRef, useState } from "react";
import { Item, Section } from "./content";
import { Arrow, Artwork } from "./Art";
import { measure, offset, pose, wrap } from "./cylinder";

type Props = {
  section: Section;
  selected: Item | null;
  select: React.Dispatch<React.SetStateAction<Item | null>>;
};

export function CylinderCarousel({ section, selected, select: setSelected }: Props) {
  const { items, id, title } = section;
  const count = items.length;
  const [current, setCurrent] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const caption = useRef<HTMLDivElement>(null);
  const turn = useRef<(step: number) => void>(() => {});
  const selectItem = useRef<(index: number) => void>(() => {});
  const item = items[current];
  const playing = selected === item && item.media.type === "film";

  useLayoutEffect(() => {
    const root = stage.current!;
    const words = caption.current!;
    const faces = Array.from(root.querySelectorAll<HTMLButtonElement>(".nh-face"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let geometry = measure(root.clientWidth, count);
    let position = 0, target = 0, front = 0, frame = 0, last = 0;
    let wheelTimer = 0, resizeFrame = 0, stageWidth = 0;
    let drag: { id: number; x: number; y: number; start: number; time: number; speed: number } | null = null;
    let swiped = false;

    function paint() {
      const g = geometry;
      const next = wrap(Math.round(position), count);
      const transfer = next !== front && document.activeElement === faces[front];
      if (next !== front) {
        front = next;
        setCurrent(next);
      }
      const delta = Math.abs(position - Math.round(position));
      words.style.opacity = String(Math.max(0, 1 - delta * 3));
      faces.forEach((face, i) => {
        const d = offset(i - position, count);
        if (Math.abs(d) >= g.sides + 1) {
          face.hidden = true;
          return;
        }
        face.hidden = false;
        const p = pose(g, d);
        const photo = face.firstElementChild as HTMLElement;
        const shift = "translate(-50%, -50%) ";
        face.style.transform = reduce.matches
          ? shift + `translate(${p.x}px,${p.y}px) scale(${p.width / g.active},${p.sy})`
          : shift + `translate3d(${p.x}px,${p.y}px,${p.z}px) rotateY(${p.yaw}rad) scale(${p.sx},${p.sy})`;
        photo.style.transform = shift + `scale(${p.height / p.width * 16 / 9},${16 / 9})`;
        face.style.borderRadius = p.rounding + "% / " + p.rounding * p.width / p.height + "%";
        face.style.opacity = String(p.opacity);
        face.style.zIndex = String(p.layer);
        face.style.pointerEvents = p.opacity < 0.15 ? "none" : "";
        const play = face.lastElementChild as HTMLElement;
        play.style.opacity = String(Math.max(0, 1 - Math.abs(d) * 4));
      });
      if (transfer) faces[next].focus({ preventScroll: true });
    }

    function resize() {
      stageWidth = root.clientWidth;
      if (!stageWidth) return;
      geometry = measure(stageWidth, count);
      root.style.setProperty("--art-width", geometry.active + "px");
      root.style.setProperty("--art-height", geometry.height + "px");
      paint();
    }
    function finish() {
      cancelAnimationFrame(frame);
      frame = 0;
      position = target = wrap(target, count);
      paint();
    }
    function tick(now: number) {
      const ms = Math.max(0, now - last);
      last = now;
      position += (target - position) * (1 - Math.exp(-ms / 82));
      if (Math.abs(target - position) < 0.008) return finish();
      paint();
      frame = requestAnimationFrame(tick);
    }
    function stopFilm() {
      setSelected(active => active?.media.type === "film" && items.includes(active) ? null : active);
    }
    function snap(to: number) {
      if (Math.round(to) !== target) stopFilm();
      target = Math.round(to);
      if (reduce.matches || position === target) return finish();
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    turn.current = step => snap(target + step);
    function select(index: number) {
      snap(position + offset(index - position, count));
    }
    selectItem.current = select;

    function down(e: PointerEvent) {
      if ((e.target as Element).closest(".nh-player")) return;
      if (!e.isPrimary || e.button !== 0) return;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      swiped = false;
      drag = { id: e.pointerId, x: e.clientX, start: e.clientX, y: e.clientY, time: e.timeStamp, speed: 0 };
    }
    function move(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.start;
      if (!swiped) {
        if (Math.max(Math.abs(dx), Math.abs(e.clientY - drag.y)) < 7) return;
        if (Math.abs(e.clientY - drag.y) >= Math.abs(dx)) { drag = null; return; }
        swiped = true;
        stopFilm();
        cancelAnimationFrame(frame);
        frame = 0;
      }
      const step = (drag.x - e.clientX) / geometry.first;
      drag.speed = 0.65 * step / Math.max(8, e.timeStamp - drag.time) + 0.35 * drag.speed;
      drag.time = e.timeStamp;
      drag.x = e.clientX;
      if (!reduce.matches) { position += step; paint(); }
    }
    function up(e: PointerEvent) {
      if (!drag || drag.id !== e.pointerId) return;
      if (swiped) {
        const dx = drag.start - drag.x;
        const coast = e.type === "pointerup" && e.timeStamp - drag.time < 95 ? drag.speed * 150 : 0;
        if (reduce.matches) snap(target + (Math.abs(dx) > 20 ? Math.sign(dx) : 0));
        else {
          const projected = position + Math.min(0.95, Math.max(-0.95, coast));
          const forceStep = Math.abs(dx) > geometry.first * 0.22 && Math.round(projected) === target;
          snap(forceStep ? target + Math.sign(dx) : projected);
        }
      }
      drag = null;
    }
    function preventDragClick(e: MouseEvent) {
      if ((e.target as Element).closest(".nh-player")) return;
      if (swiped && e.detail > 0) { e.preventDefault(); e.stopPropagation(); }
    }
    function wheel(e: WheelEvent) {
      if (drag || e.ctrlKey || e.metaKey || (!e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX))) return;
      e.preventDefault();
      if (!wheelTimer) snap(target + Math.sign(e.deltaX || e.deltaY));
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => { wheelTimer = 0; }, 120);
    }
    const observer = new ResizeObserver(() => {
      if (root.clientWidth === stageWidth) return;
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(resize);
    });
    observer.observe(root);
    const visible = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting && frame) finish(); });
    visible.observe(root);
    reduce.addEventListener("change", finish);
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    root.addEventListener("lostpointercapture", up);
    root.addEventListener("click", preventDragClick, true);
    root.addEventListener("wheel", wheel, { passive: false });
    resize();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(resizeFrame);
      visible.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(wheelTimer);
      reduce.removeEventListener("change", finish);
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("lostpointercapture", up);
      root.removeEventListener("click", preventDragClick, true);
      root.removeEventListener("wheel", wheel);
    };
  }, [count, items, setSelected]);

  function activate() {
    if (item.media.type !== "link") setSelected(playing ? null : item);
    else if (item.link.startsWith("mailto:")) window.location.href = item.link;
    else window.open(item.link, "_blank", "noopener,noreferrer");
  }

  return <section id={id} className="nh-section" aria-roledescription="carousel" aria-labelledby={id + "-heading"}
    onKeyDown={e => {
      if (e.target instanceof HTMLVideoElement) return;
      if (e.altKey || e.ctrlKey || e.metaKey || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault();
      turn.current(e.key === "ArrowLeft" ? -1 : 1);
    }}>
    <div className="nh-line">
      <h2 id={id + "-heading"}>{title}</h2>
      <div className="nh-controls">
        <button type="button" aria-label={"Previous " + title} onClick={() => turn.current(-1)}><Arrow angle={180} /></button>
        <span aria-hidden="true">{current + 1} / {count}</span>
        <button type="button" aria-label={"Next " + title} onClick={() => turn.current(1)}><Arrow /></button>
      </div>
    </div>
    <div className="nh-stage" ref={stage}>
      {items.map((entry, i) => <button type="button" key={entry.id} className="nh-face"
        style={{ visibility: playing && i === current ? "hidden" : undefined }}
        tabIndex={i === current && !playing ? 0 : -1}
        aria-label={(i === current ? (entry.media.type === "film" ? "Play" : entry.action) : "Show") + " " + entry.title}
        onClick={() => {
          selectItem.current(i);
          if (i === current) activate();
        }}>
        <Artwork item={entry} priority={id === "conducting" && i === 0} />
        <span className={entry.media.type === "film" ? "nh-play" : ""} aria-hidden="true" />
      </button>)}
      {playing && item.media.type === "film" && (item.media.youtube
        ? <iframe className="nh-player" title={item.title}
            src={"https://www.youtube-nocookie.com/embed/" + item.media.youtube + "?autoplay=1&playsinline=1"}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        : <video className="nh-player" src={item.link} controls autoPlay playsInline aria-label={item.title} />)}
    </div>
    <div className="nh-info" ref={caption}>
      <div aria-live="polite" aria-atomic="true">
        <h3>{item.title}</h3>
        <p>{item.caption}</p>
      </div>
      {item.media.type !== "link"
        ? <button type="button" onClick={activate}>
            {playing ? "Close video" : item.media.type === "film" ? "Play video" : item.action}
          </button>
        : <a href={item.link} target={item.link.startsWith("https:") ? "_blank" : undefined} rel="noopener noreferrer">{item.action}</a>}
    </div>
  </section>;
}
