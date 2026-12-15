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
  waveRecipe: (recipe: Recipe) => { paper: string; frame: { track: string }; inks: string[] };
  render: (
    canvas: HTMLCanvasElement,
    recipe: Recipe,
    options: { mode: string; fontSize: number; transparent: boolean }
  ) => string;
};

declare global {
  interface Window {
    JPDesign?: DesignEngine;
  }
}

export const designSystemPath = "/backstage/design-system";
const textures = [
  { name: "orbit", mode: "orbit", width: 1320, height: 1320, fontSize: 9 },
  { name: "crest", mode: "orbit", width: 600, height: 600, fontSize: 8 },
  { name: "ribbon", mode: "ribbon", width: 1440, height: 320, fontSize: 8 },
] as const;

let engineRequest: Promise<DesignEngine> | undefined;

function loadEngine() {
  if (window.JPDesign) return Promise.resolve(window.JPDesign);
  if (!engineRequest) {
    engineRequest = new Promise<DesignEngine>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `${designSystemPath}/design-engine.js?v=1.1.0`;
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
  const wave = engine.waveRecipe(recipe);
  const canvas = document.createElement("canvas");

  const style = Object.fromEntries(textures.map(({ name, mode, width, height, fontSize }) => {
    canvas.width = width;
    canvas.height = height;
    engine.render(canvas, recipe, { mode, fontSize, transparent: true });
    return [`--${name}`, `url("${canvas.toDataURL()}")`];
  }));

  const record = {
    ...recipe,
    wave,
    font: "bold monospace",
    transparent: true,
    textures,
  };

  return { style: { ...style, "--paper": wave.paper }, record: JSON.stringify(record) };
}
