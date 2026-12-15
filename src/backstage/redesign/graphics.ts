type DesignInput = {
  title: string;
  path: string;
  topic: "music" | "performance";
};

type Recipe = {
  version: string;
  shape: string;
  seed: number;
  palette: { id: number; colors: string[] };
};

type DesignEngine = {
  glyphs: string;
  shapes: Record<string, { name: string }>;
  derive: (input: DesignInput & { shape?: string }) => Recipe;
  render: (
    canvas: HTMLCanvasElement,
    recipe: Recipe,
    options: { fontSize: number; transparent: boolean }
  ) => string;
};

declare global {
  interface Window {
    JPDesign?: DesignEngine;
  }
}

export const designSystemPath = "/backstage/design-system";

let engineRequest: Promise<DesignEngine> | undefined;

function loadEngine() {
  if (window.JPDesign) return Promise.resolve(window.JPDesign);
  if (!engineRequest) {
    engineRequest = new Promise<DesignEngine>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `${designSystemPath}/design-engine.js?v=1.2.0`;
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

export async function drawTextures(input: DesignInput) {
  const engine = await loadEngine();
  const canvas = document.createElement("canvas");
  const size = 768;
  const fontSize = 14;
  canvas.width = canvas.height = size;
  // Measure the same typeface as the page. A blocked web font falls back to serif.
  await document.fonts?.load(`700 ${fontSize}px "EB Garamond"`, engine.glyphs).catch(() => {});

  const designs = Object.keys(engine.shapes).map(shape => engine.derive({ ...input, shape }));
  const style = Object.fromEntries(designs.map(design => {
    engine.render(canvas, design, { fontSize, transparent: true });
    return [`--print-${design.shape}`, `url("${canvas.toDataURL()}")`];
  }));

  const record = {
    ...engine.derive(input),
    textures: engine.shapes,
    width: size, height: size, fontSize, transparent: true,
  };
  return { style, record: JSON.stringify(record) };
}
