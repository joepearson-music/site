import { DesignInput, prepareDesign } from "../../layout/graphics";

type Glyph = {
  x: number; y: number; ink: string; text: string;
  erase: () => void;
};

export function afterPageLoad(page: HTMLElement, start: () => void) {
  let cancelled = false;
  async function ready() {
    const images = Array.from(page.querySelectorAll("img"));
    await Promise.all([document.fonts?.ready, ...images.map(img => img.decode?.().catch(() => {}))]);
    if (!cancelled) start();
  }
  if (document.readyState === "complete") ready();
  else window.addEventListener("load", ready, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener("load", ready);
  };
}

function gravity(layer: HTMLElement) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const size = 14;
  const landed = new Map<HTMLElement, number>();
  const moving = new Map<HTMLElement, { x: number; y: number; speed: number }>();
  let levels: number[] = [];
  let frame = 0, last = 0;

  function columnAt(x: number) {
    const col = Math.min(levels.length - 1, Math.floor(x * levels.length));
    if (col > 0 && levels[col - 1] < levels[col]) return col - 1;
    if (col + 1 < levels.length && levels[col + 1] < levels[col]) return col + 1;
    return col;
  }

  function settle(node: HTMLElement, column: number) {
    node.style.bottom = levels[column] + "px";
    node.style.left = (column + 0.5) / levels.length * 100 + "%";
    node.style.transform = "translateX(-50%)";
    levels[column] += size;
  }

  function resize() {
    const columns = Math.max(1, Math.floor(layer.clientWidth / size));
    if (columns === levels.length) return;
    levels = Array(columns).fill(0);
    landed.forEach((x, node) => settle(node, columnAt(x)));
  }

  function tick(now: number) {
    const dt = Math.max(0, Math.min(0.04, (now - last) / 1000));
    last = now;
    const height = layer.clientHeight;
    moving.forEach((p, node) => {
      const column = columnAt(p.x);
      const floor = height - levels[column] - size;
      p.speed += 1850 * dt;
      p.y += p.speed * dt;
      if (p.y >= floor || reduced.matches) {
        p.y = floor;
        node.style.left = (column + 0.5) / levels.length * 100 + "%";
        p.speed = -Math.min(360, p.speed * 0.2);
        if (reduced.matches || p.speed > -80) {
          settle(node, column);
          landed.set(node, p.x);
          moving.delete(node);
          return;
        }
      }
      node.style.transform = `translate3d(-50%,${p.y + size - height}px,0) scale(1.35)`;
    });
    frame = moving.size ? requestAnimationFrame(tick) : 0;
  }

  function drop(glyph: Glyph) {
    const node = document.createElement("span");
    node.textContent = glyph.text;
    node.style.color = glyph.ink;
    const x = glyph.x / layer.clientWidth;
    const y = glyph.y - size / 2;
    node.style.left = x * 100 + "%";
    node.style.transform = `translate(-50%,${y + size - layer.clientHeight}px)`;
    moving.set(node, { x, y, speed: 0 });
    layer.append(node);
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function stop() {
    cancelAnimationFrame(frame);
    layer.replaceChildren();
  }
  return { drop, resize, stop };
}

export async function prepareFallingMargins(input: DesignInput) {
  const { engine, recipe } = await prepareDesign(input);
  // Use even lighting so the fine inner rings stand out at phone sizes.
  const trefoil = { ...engine.derive({ ...input, shape: "trefoil" }), frame: null };
  const centerCell = { ...engine.cellMetrics(6), width: 3.5, height: 4.5 };
  const centerRamp = engine.calibrate(6);
  // Turn each smaller pair of contours inward while keeping the type upright.
  const layers = [1.03, 0.54, 0.285, 0.15].map((scale, i) => ({
    cos: Math.cos(i * 0.25) / scale,
    sin: Math.sin(i * 0.25) / scale,
  }));

  function centerpiece(x: number, y: number) {
    let strongest = null;
    for (const { cos, sin } of layers) {
      const point = engine.sample(x * cos + y * sin, y * cos - x * sin, trefoil);
      if (point && (!strongest || point.weight > strongest.weight)) strongest = point;
    }
    if (!strongest) return null;
    const ridge = Math.min(1, Math.max(0, (strongest.weight - 0.415) * 2.25));
    return { ink: strongest.ink, probability: 0.22 + ridge * 0.78, weight: 0.16 + ridge * 0.83 };
  }

  return (layer: HTMLDivElement) => {
    const page = layer.parentElement!;
    const margins = Array.from(layer.children) as HTMLElement[];
    const center = page.querySelector<HTMLElement>(".nh-trefoil")!;
    const physics = gravity(page.querySelector<HTMLElement>(".nh-drops")!);
    const glyphs = new Set<Glyph>();
    const released = new Set<string>();
    let width = 0, height = 0;
    let tap: { id: number; x: number; y: number } | null = null;

    function draw() {
      // Anchor physics to the artwork itself, independent of the page copy.
      const bounds = layer.getBoundingClientRect();
      const box = center.getBoundingClientRect();
      const bottom = Math.ceil(box.bottom - bounds.top);
      if (width === layer.clientWidth && height === bottom) return;
      width = layer.clientWidth;
      height = bottom;
      if (!width || !height) return;
      physics.resize();
      glyphs.clear();
      const ratio = Math.min(2, Math.ceil(window.devicePixelRatio || 1));
      const fontSize = width < 600 ? 8 : 9;
      const sideCell = engine.cellMetrics(fontSize);
      const sideRamp = engine.calibrate(fontSize);
      for (const margin of [...margins, center]) {
        const middle = margin === center;
        const cell = middle ? centerCell : sideCell;
        const ramp = middle ? centerRamp : sideRamp;
        const h = middle ? center.clientHeight : height;
        const left = margin.getBoundingClientRect().left - bounds.left;
        const top = middle ? box.top - bounds.top : 0;
        const right = margin.dataset.side === "right";
        const field = engine.scrollField(recipe, right ? "right" : "left");
        const w = margin.clientWidth;
        const canvas = document.createElement("canvas");
        canvas.width = w * ratio;
        canvas.height = h * ratio;
        const ctx = canvas.getContext("2d")!;
        ctx.scale(ratio, ratio);
        ctx.font = cell.font;
        ctx.textBaseline = "middle";
        ctx.textAlign = "center";
        for (let row = 0; row < Math.floor(h / cell.height); row++) {
          const y = (row + 0.5) * cell.height;
          const fade = middle ? 1 : Math.min(1, (height - y) / (height * 0.35));
          for (let col = 0; col < Math.floor(w / cell.width); col++) {
            const x = (col + 0.5) * cell.width;
            // On phones the two margins extend behind the center print.
            if (!middle && y >= box.top - bounds.top && Math.abs(left + x - width / 2) < box.width / 2) continue;
            const point = middle
              ? centerpiece(2 * x / w - 1, 2 * y / h - 1)
              : field(right ? 1 - x / w : x / w, y / w);
            if (!point || (engine.bayer[row % 4][col % 4] + 0.5) / 16 >= Math.min(0.94, point.probability * 1.22) * fade) continue;
            const text = engine.quantize(point.weight * fade, col + 1, row + 2, ramp);
            if (!text) continue;
            const key = `${margin.dataset.side ?? "center"}:${col}:${row}`;
            if (released.has(key)) continue;
            ctx.fillStyle = point.ink;
            ctx.fillText(text, x, y, cell.width);
            glyphs.add({
              x: left + x, y: top + y, text, ink: point.ink,
              erase() {
                released.add(key);
                ctx.clearRect(x - cell.width / 2, y - cell.height / 2, cell.width, cell.height);
              },
            });
          }
        }
        margin.replaceChildren(canvas);
      }
    }

    function release(event: PointerEvent, radius: number) {
      if ((event.target as Element).closest("nav, a, button, dialog, .nh-line, .nh-stage")) return;
      const rect = layer.getBoundingClientRect();
      const x = event.clientX - rect.left, y = event.clientY - rect.top;
      if (y > height) return;
      let closest: Glyph | undefined;
      let best = radius * radius;
      glyphs.forEach(glyph => {
        const distance = (glyph.x - x) ** 2 + (glyph.y - y) ** 2;
        if (distance < best) { best = distance; closest = glyph; }
      });
      if (!closest) return;
      glyphs.delete(closest);
      closest.erase();
      physics.drop(closest);
    }

    function hover(event: PointerEvent) {
      if (event.pointerType === "mouse" && !event.buttons) release(event, 9);
    }
    function down(event: PointerEvent) {
      if (event.isPrimary && event.pointerType !== "mouse") {
        tap = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }
    }
    function up(event: PointerEvent) {
      if (tap?.id !== event.pointerId) return;
      if (event.type === "pointerup" && Math.hypot(tap.x - event.clientX, tap.y - event.clientY) < 10) {
        release(event, 15);
      }
      tap = null;
    }

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(layer);
    observer.observe(center);
    const cancelLoad = afterPageLoad(page, () => {
      page.addEventListener("pointermove", hover, { passive: true });
      page.addEventListener("pointerdown", down, { passive: true });
      page.addEventListener("pointerup", up, { passive: true });
      page.addEventListener("pointercancel", up, { passive: true });
    });

    return () => {
      cancelLoad();
      page.removeEventListener("pointermove", hover);
      page.removeEventListener("pointerdown", down);
      page.removeEventListener("pointerup", up);
      page.removeEventListener("pointercancel", up);
      observer.disconnect();
      physics.stop();
      center.replaceChildren();
      for (const margin of margins) margin.replaceChildren();
    };
  };
}
