import { useLayoutEffect, useRef, useState } from "react";

// Keep native scrolling, momentum and anchor navigation. Each face has an
// untransformed measuring box, so a warped card never feeds back into layout.
export function useGenie() {
  const stage = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  useLayoutEffect(() => {
    const frames = Array.from(stage.current!.children) as HTMLElement[];
    const visible = new Set<HTMLElement>();
    let frame = 0, active = 0;
    function draw() {
      frame = 0;
      const h = window.innerHeight;
      // Batch reads before writes. Only the entering and leaving faces move.
      const positions = Array.from(visible, el => {
        const bounds = el.getBoundingClientRect();
        return { el, distance: (bounds.top + bounds.height / 2 - h * 0.54) / h };
      });
      let closest = Infinity;
      let current = 0;
      for (const { el, distance } of positions) {
        if (Math.abs(distance) < closest) {
          closest = Math.abs(distance);
          current = frames.indexOf(el);
        }
        const face = el.firstElementChild as HTMLElement;
        const words = face.lastElementChild as HTMLElement;
        const progress = Math.min(1, Math.max(0, (Math.abs(distance) - 0.23) / 0.53));
        const pinch = progress * progress * (3 - 2 * progress);
        const signed = Math.sign(distance) * pinch;
        // Tip the departing edge away from the eye and pull it to the right.
        // The incoming edge opens out along the inverse perspective curve.
        face.style.transform = pinch === 0 ? "" :
          `perspective(480px) translate3d(${pinch * 23}%,0,0) rotateX(${signed * 49}deg) skewX(${-signed * 13}deg) scale(${1 - pinch * 0.67},${1 + pinch * 0.24})`;
        words.style.opacity = String(Math.max(0, 1 - pinch * 3.5));
      }
      if (positions.length && current !== active) {
        active = current;
        setIndex(current);
      }
    }
    function queue() {
      if (visible.size && !frame) frame = requestAnimationFrame(draw);
    }
    const visibility = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        const el = entry.target as HTMLElement;
        const face = el.firstElementChild as HTMLElement;
        if (entry.isIntersecting) {
          visible.add(el);
          face.style.willChange = "transform";
        } else {
          visible.delete(el);
          face.style.willChange = "";
          face.style.transform = "";
        }
      });
      queue();
    }, { rootMargin: "240px 0px" });
    frames.forEach(el => visibility.observe(el));
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      visibility.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);
  return { stage, index };
}
