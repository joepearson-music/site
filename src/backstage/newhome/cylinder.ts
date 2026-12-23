import { useLayoutEffect, useRef, useState } from "react";

export const wrap = (x: number, n: number) => ((x % n) + n) % n;
export const offset = (x: number, n: number) => wrap(x + n / 2, n) - n / 2;
const clamp = (x: number, limit: number) => Math.min(limit, Math.max(-limit, x));

// Window a constant-radius cylinder around the viewer. Short sets wrap at the
// sides, so three packages have the same curvature as the fourteen-track LP.
export function useCylinder(count: number) {
  const stage = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const rotate = useRef<(delta: number) => void>(() => {});
  useLayoutEffect(() => {
    const root = stage.current!;
    const faces = Array.from(root.children) as HTMLButtonElement[];
    const angle = 42;
    let position = 0, target = 0, front = 0, width = 0, radius = 0;
    let frame = 0, last = 0, wheelTimer = 0, wheelStart = 0;
    let drag: { pointer: number; start: number; x: number; t: number; velocity: number } | null = null;
    let moved = false;
    function paint() {
      const next = wrap(Math.round(position), count);
      if (next !== front) {
        const focus = document.activeElement === faces[front];
        front = next;
        setIndex(front);
        if (focus) faces[front].focus({ preventScroll: true });
      }
      faces.forEach((face, i) => {
        const d = offset(i - position, count);
        const distance = Math.abs(d);
        if (distance > 1.5) {
          if (!face.hidden) face.hidden = true;
          return;
        }
        if (face.hidden) face.hidden = false;
        face.style.transform = `translateZ(${-radius}px) rotateY(${angle * d}deg) translateZ(${radius}px)`;
        face.style.opacity = String(Math.min(1, (1.5 - distance) * 2) * (1 - Math.min(1, distance) * 0.38));
        face.style.zIndex = distance < 0.5 ? "2" : "1";
      });
    }
    function tick(now: number) {
      frame = 0;
      const seconds = Math.min(40, now - last) / 1000;
      last = now;
      position += (target - position) * (1 - Math.exp(-10.5 * seconds));
      if (Math.abs(target - position) < 0.0006) position = target;
      paint();
      if (position !== target) frame = requestAnimationFrame(tick);
    }
    function animate() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
    function step(delta: number) {
      window.clearTimeout(wheelTimer);
      wheelTimer = 0;
      target = Math.round(target) + delta;
      animate();
    }
    rotate.current = step;

    function measure() {
      width = faces[0].offsetWidth || faces[front].offsetWidth;
      radius = (width + Math.min(32, width * 0.04)) / (2 * Math.tan(angle * Math.PI / 360));
      root.style.perspective = `${width * 1.45}px`;
      paint();
    }
    function settle() {
      cancelAnimationFrame(frame);
      window.clearTimeout(wheelTimer);
      wheelTimer = 0;
      drag = null;
      frame = 0;
      position = target = Math.round(target);
      paint();
    }
    function down(e: PointerEvent) {
      if (e.button !== 0 || !e.isPrimary) return;
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      drag = { pointer: e.pointerId, start: e.clientX, x: e.clientX, t: e.timeStamp, velocity: 0 };
      moved = false;
    }
    function move(e: PointerEvent) {
      if (!drag || drag.pointer !== e.pointerId) return;
      if (!moved) {
        if (Math.abs(e.clientX - drag.start) < 6) return;
        moved = true;
        root.setPointerCapture(e.pointerId);
        cancelAnimationFrame(frame);
        frame = 0;
        window.clearTimeout(wheelTimer);
        wheelTimer = 0;
      }
      const delta = (drag.x - e.clientX) / (width * 0.82);
      drag.velocity = 0.35 * drag.velocity + 0.65 * delta / Math.max(8, e.timeStamp - drag.t);
      drag.x = e.clientX;
      drag.t = e.timeStamp;
      position += delta;
      target = position;
      paint();
    }
    function up(e: PointerEvent) {
      if (!drag || drag.pointer !== e.pointerId) return;
      if (moved) {
        const coast = e.timeStamp - drag.t < 90 ? clamp(drag.velocity * 205, 1.25) : 0;
        const travel = (drag.start - e.clientX) / width;
        target = Math.round(position + coast);
        if (Math.abs(travel) > 0.12 && Math.abs(travel) < 0.4 && target === Math.round(position)) {
          target = travel > 0 ? Math.ceil(position) : Math.floor(position);
        }
        animate();
      }
      drag = null;
    }
    function click(e: MouseEvent) {
      if (moved && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    function wheel(e: WheelEvent) {
      if (drag || e.ctrlKey || e.metaKey) return;
      const vertical = !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX);
      const delta = (vertical ? e.deltaY : e.deltaX || e.deltaY) * (e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? width : 1);
      // Leave a vertical exit at either end. Sideways gestures can keep spinning.
      const current = wrap(Math.round(target), count);
      if (vertical) {
        const bounds = root.getBoundingClientRect();
        if (bounds.bottom < bounds.height * 0.65 || bounds.top > window.innerHeight - bounds.height * 0.65) return;
        if ((current === 0 && delta < 0) || (current === count - 1 && delta > 0)) return;
      }
      e.preventDefault();
      if (!wheelTimer) wheelStart = Math.round(target);
      window.clearTimeout(wheelTimer);
      const fraction = clamp(delta / (vertical ? 180 : 310), 1);
      target += fraction;
      animate();
      wheelTimer = window.setTimeout(() => {
        const distance = target - wheelStart;
        // Low-resolution wheels can send a single small event for a full notch.
        step(Math.abs(distance) >= 0.16 && Math.round(target) === wheelStart ? Math.sign(distance) : 0);
      }, 105);
    }
    const resize = new ResizeObserver(measure);
    resize.observe(root);
    const visibility = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) settle(); });
    visibility.observe(root);
    root.addEventListener("wheel", wheel, { passive: false });
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    root.addEventListener("click", click, true);
    measure();
    return () => {
      resize.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(wheelTimer);
      root.removeEventListener("wheel", wheel);
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("click", click, true);
    };
  }, [count]);
  return { stage, index, rotate };
}
