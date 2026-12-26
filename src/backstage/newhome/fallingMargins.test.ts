import { prepareFallingMargins } from "./fallingMargins";

test("center and margin glyphs fall without a page heading", async () => {
  const page = document.createElement("div");
  page.innerHTML = '<div><div data-side="left"></div></div><div class="nh-trefoil"></div><div class="nh-drops"></div>';
  const layer = page.firstElementChild as HTMLDivElement;
  const center = page.querySelector<HTMLElement>(".nh-trefoil")!;
  const drops = page.querySelector<HTMLElement>(".nh-drops")!;
  for (const node of [layer, layer.firstElementChild!, center, drops]) {
    Object.defineProperty(node, "clientWidth", { value: node === center || node === layer.firstElementChild ? 40 : 120 });
    Object.defineProperty(node, "clientHeight", { value: node === drops ? 500 : 40 });
  }
  center.getBoundingClientRect = () => ({ left: 40, top: 0, bottom: 40 } as DOMRect);
  const previous = [window.JPDesign, window.matchMedia, window.ResizeObserver] as const;
  const point = () => ({ probability: 1, weight: 1, ink: "black" });
  window.JPDesign = {
    derive: jest.fn(), sample: point, scrollField: () => point,
    cellMetrics: () => ({ width: 10, height: 10 }), calibrate: () => [],
    bayer: Array(4).fill([0, 0, 0, 0]), quantize: () => "X",
  } as unknown as typeof window.JPDesign;
  window.matchMedia = jest.fn().mockReturnValue({ matches: false });
  window.ResizeObserver = jest.fn().mockImplementation(() => ({
    observe: (node: Element) => expect(node).toBeInstanceOf(Element), disconnect: jest.fn(),
  }));
  const context = jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    scale: jest.fn(), fillText: jest.fn(), clearRect: jest.fn(),
  } as unknown as CanvasRenderingContext2D);
  const frame = jest.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
  let cleanup: (() => void) | undefined;
  try {
    const mount = await prepareFallingMargins({ title: "Home", path: "/", topic: "music" });
    cleanup = mount(layer);
    window.dispatchEvent(new Event("load"));
    await new Promise(resolve => setTimeout(resolve, 0));
    for (const clientX of [5, 45]) {
      page.dispatchEvent(Object.assign(new MouseEvent("pointermove", { clientX, clientY: 5 }), { pointerType: "mouse" }));
    }
    expect(drops.children).toHaveLength(2);
    const glyph = drops.firstElementChild as HTMLElement;
    const start = glyph.style.transform;
    frame.mock.calls[0][0](performance.now() + 40);
    expect(glyph.style.transform).not.toBe(start);
    const now = performance.now();
    for (let i = 1; i <= 40; i++) frame.mock.calls[i]?.[0](now + 40 * (i + 1));
    expect(glyph.style.bottom).toBe("0px");
  } finally {
    cleanup?.();
    frame.mockRestore();
    context.mockRestore();
    [window.JPDesign, window.matchMedia, window.ResizeObserver] = previous;
  }
});
