export type DesignInput = {
  title: string;
  path: string;
  topic: "music" | "performance" | "education";
};

type Recipe = {
  version: string;
  seed: number;
  paper: string;
  printColors: string[];
};

type Side = "left" | "right";

type InkPoint = { ink: string; weight: number; probability: number } | null;

type DesignEngine = {
  glyphs: string;
  shapes: Record<string, { name: string }>;
  scrollDefaults: { distortion: number; islands: number };
  sample: (x: number, y: number, design: Recipe) => InkPoint;
  derive: (input: DesignInput & { shape?: string }) => Recipe;
  cellMetrics: (size: number) => { width: number; height: number; font: string };
  bayer: number[][];
  calibrate: (size: number) => { g: string; v: number }[];
  quantize: (value: number, col: number, row: number, ramp: { g: string; v: number }[]) => string;
  scrollField: (recipe: Recipe, side: Side) =>
    (x: number, y: number) => InkPoint;
  render: (
    canvas: HTMLCanvasElement,
    recipe: Recipe,
    options: {
      mode: "scroll"; side: Side; fontSize: number; transparent: true;
      firstRow: number; pixelRatio: number;
    }
  ) => string;
};

declare global {
  interface Window {
    JPDesign?: DesignEngine;
  }
}

const designSystemPath = "/backstage/design-system";

let engineRequest: Promise<DesignEngine> | undefined;

function loadEngine() {
  if (window.JPDesign) return Promise.resolve(window.JPDesign);
  if (!engineRequest) {
    engineRequest = new Promise<DesignEngine>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `${designSystemPath}/design-engine.js?v=1.3.0`;
      script.onload = () => {
        if (window.JPDesign) resolve(window.JPDesign);
        else reject(new Error("Graphic Grammar engine did not initialize"));
      };
      script.onerror = () => {
        script.remove();
        reject(new Error("Graphic Grammar engine could not load"));
      };
      document.head.append(script);
    }).catch((error) => {
      engineRequest = undefined;
      throw error;
    });
  }
  return engineRequest;
}

// A canvas per strip keeps the open album below browser canvas limits.
// Every strip uses the same page coordinates, including its Bayer grid.
const rowsPerStrip = 96;

export async function prepareDesign(input: DesignInput) {
  const engine = await loadEngine();
  const recipe = engine.derive(input);
  await document.fonts?.load('700 11px "EB Garamond"', engine.glyphs).catch(() => {});

  return { engine, recipe };
}

export async function prepareMargins(input: DesignInput) {
  const { engine, recipe } = await prepareDesign(input);
  return (layer: HTMLDivElement) => {
    const margins = Array.from(layer.children) as HTMLDivElement[];
    let width = 0;
    let stripHeight = 0;
    let fontSize = 0;
    const ratio = Math.min(2, Math.ceil(window.devicePixelRatio || 1));

    function draw(canvas: HTMLCanvasElement) {
      canvas.width = width * ratio;
      canvas.height = stripHeight * ratio;
      engine.render(canvas, recipe, {
        mode: "scroll", fontSize, transparent: true, pixelRatio: ratio,
        side: canvas.dataset.side as Side, firstRow: Number(canvas.dataset.row),
      });
    }

    // Prepaint the next section without changing previously printed rows.
    const visible = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const canvas = entry.target as HTMLCanvasElement;
        if (!entry.isIntersecting || !layer.contains(canvas)) continue;
        visible.unobserve(canvas);
        draw(canvas);
      }
    }, { rootMargin: "1200px 0px" });

    function layout() {
      const nextWidth = margins[0].clientWidth;
      if (!nextWidth) return;
      if (width !== nextWidth) {
        visible.disconnect();
        for (const margin of margins) margin.replaceChildren();
        width = nextWidth;
        fontSize = width < 260 ? 9 : 11;
        stripHeight = rowsPerStrip * engine.cellMetrics(fontSize).height;
        layer.parentElement?.setAttribute("data-graphic-grammar", JSON.stringify({
          ...recipe, shapes: engine.shapes, settings: engine.scrollDefaults,
          mode: "scroll", width, fontSize, pixelRatio: ratio, rowsPerStrip,
        }));
      }
      const count = Math.ceil(layer.clientHeight / stripHeight);
      for (const margin of margins) {
        while (margin.childElementCount > count) {
          const last = margin.lastElementChild!;
          visible.unobserve(last);
          last.remove();
        }
        while (margin.childElementCount < count) {
          const canvas = document.createElement("canvas");
          const index = margin.childElementCount;
          canvas.dataset.row = String(index * rowsPerStrip);
          canvas.dataset.side = margin.dataset.side;
          canvas.style.height = stripHeight + "px";
          margin.append(canvas);
          if (index < 2) draw(canvas);
          else visible.observe(canvas);
        }
      }
    }
    layout();
    const size = new ResizeObserver(layout);
    size.observe(margins[0]);
    return () => {
      size.disconnect();
      visible.disconnect();
      for (const margin of margins) margin.replaceChildren();
      layer.parentElement?.removeAttribute("data-graphic-grammar");
    };
  };
}
