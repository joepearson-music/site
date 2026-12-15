type DesignInput = {
  title: string;
  path: string;
  topic: "music" | "performance";
  paletteId?: number;
};

type Recipe = {
  version: string;
  seed: number;
  palette: { id: number; colors: string[] };
};

type DesignEngine = {
  derive: (input: DesignInput) => Recipe;
  role: (tag: string, recipe: Recipe) => object;
  render: (
    canvas: HTMLCanvasElement,
    recipe: Recipe,
    options: { mode: string; fontSize: number }
  ) => string;
};

declare global {
  interface Window {
    JPDesign?: DesignEngine;
  }
}

export const designSystemPath = "/backstage/design-system";
const paper = "#f7f5ee";
const textures = [
  { name: "margin", role: "body", width: 216, height: 216, fontSize: 8 },
  { name: "heading", role: "h1", width: 176, height: 176, fontSize: 9 },
  { name: "rule", role: "section", width: 192, height: 24, fontSize: 8 },
  { name: "text", role: "article", width: 24, height: 120, fontSize: 8 },
] as const;

let engineRequest: Promise<DesignEngine> | undefined;

function loadEngine() {
  if (window.JPDesign) return Promise.resolve(window.JPDesign);
  if (!engineRequest) {
    engineRequest = new Promise<DesignEngine>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `${designSystemPath}/design-engine.js`;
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
  const recipe = engine.derive(input);
  const canvas = document.createElement("canvas");

  // Use the intact Wada study as the angular inks on the reference page's paper.
  const palette = { ...recipe.palette, colors: [paper, ...recipe.palette.colors] };
  const style = Object.fromEntries(textures.map(({ name, role, width, height, fontSize }) => {
    canvas.width = width;
    canvas.height = height;
    engine.render(canvas, { ...recipe, palette }, { mode: role, fontSize });
    return [`--redesign-${name}-texture`, `url("${canvas.toDataURL()}")`];
  }));

  const record = {
    ...recipe,
    paper,
    font: "Browser canvas monospace",
    source: "Procedural radial field",
    textures: textures.map((texture) => ({
      ...texture,
      parameters: engine.role(texture.role, recipe),
    })),
  };

  return { style, record: JSON.stringify(record) };
}
