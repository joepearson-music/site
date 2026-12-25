import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react";
import Home from "../../pages/Home";
import { measure, offset, pose, wrap } from "./cylinder";
import { sections } from "./content";
import { afterPageLoad } from "./fallingMargins";
import SelfTitled from "./SelfTitled";

test("the preview has three ordered programs and a separate album", () => {
  expect(sections.map(section => [section.title, ...section.items.map(item => item.title)])).toEqual([
    ["Conducting", "Mozart 38", "Egmont Overture", "Veni Creator Spiritus", "Canzone X", "Fractal", "St. Paul's Suite"],
    ["Piano", "Lust for Life", "Sassafrass", "Persistence of Time", "Upcoming Piano Album (Teaser)", "Piano Workbook", "Score Purchase"],
    ["Booking", "Studio Recording", "Live Piano", "DJ Set", "Piano & DJ", "Music Lessons", "Arranging", "Compositions"],
  ]);
});

test("wrapping uses the shortest distance even across zero", () => {
  expect(wrap(-1, 6)).toBe(5);
  expect(offset(5, 6)).toBe(-1);
  expect(offset(-5.5, 6)).toBe(0.5);
});

test("the artwork ignores input until load and the last poster decode", async () => {
  const state = jest.spyOn(document, "readyState", "get").mockReturnValue("interactive");
  const page = document.createElement("div");
  const poster = new Image();
  page.append(poster);
  let finish!: () => void;
  poster.decode = jest.fn(() => new Promise<void>(resolve => { finish = resolve; }));
  const start = jest.fn();
  const cancel = afterPageLoad(page, start);
  try {
    expect(poster.decode).not.toHaveBeenCalled();
    expect(start).not.toHaveBeenCalled();
    window.dispatchEvent(new Event("load"));
    expect(poster.decode).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
    finish();
    await waitFor(() => expect(start).toHaveBeenCalledTimes(1));
    window.dispatchEvent(new Event("load"));
    expect(poster.decode).toHaveBeenCalledTimes(1);
  } finally {
    cancel();
    state.mockRestore();
  }
});

test("an already loaded page handles failed images and cancels on navigation", async () => {
  const state = jest.spyOn(document, "readyState", "get").mockReturnValue("complete");
  const page = document.createElement("div");
  const image = new Image();
  image.decode = () => Promise.reject(new Error("Poster unavailable"));
  page.append(image);
  const previous = jest.fn(), current = jest.fn();
  const leave = afterPageLoad(page, previous);
  leave();
  const cancel = afterPageLoad(page, current);
  try {
    await waitFor(() => expect(current).toHaveBeenCalledTimes(1));
    expect(previous).not.toHaveBeenCalled();
  } finally {
    cancel();
    state.mockRestore();
  }
});

test.each([320, 375, 390, 430, 599, 600, 768, 1023, 1024, 1440, 1600])(
  "concave arc and separation at %ipx", width => {
    for (const n of [4, 6, 7]) {
      const g = measure(width, n);
      const center = pose(g, 0);
      const side = pose(g, 1);
      expect(g.sides).toBe(width >= 1024 && n >= 5 ? 2 : 1);
      expect(center.width / center.height).toBeCloseTo(16 / 9);
      expect(center.rounding).toBe(5);
      expect(side.rounding).toBe(50);
      expect(side.width).toBeCloseTo(side.height);
      expect(center.y).toBeCloseTo(0);
      expect(side.y).toBeLessThan(center.y);
      expect(side.z).toBeGreaterThan(center.z);
      expect(pose(g, -1).y).toBeCloseTo(side.y);
      if (g.sides === 2) {
        expect(pose(g, 2).y).toBeLessThan(side.y);
        expect(pose(g, 2).z).toBeGreaterThan(side.z);
      }
      if (width >= 375 && width < 600) {
        expect(center.width / width).toBeCloseTo(0.72);
        expect(width / 2 - side.x + side.width / 2).toBeGreaterThanOrEqual(44);
      }
      let gap = Infinity;
      for (let step = 0; step <= 100; step++) {
        const distances = Array.from({ length: n }, (_, i) => offset(i - step / 100, n));
        const visible = distances.filter(d => Math.abs(d) < g.sides + 1)
          .sort((a, b) => a - b).map(d => pose(g, d));
        visible.slice(1).forEach((p, i) => {
          const prev = visible[i];
          gap = Math.min(gap, p.x - prev.x - (p.width + prev.width) / 2);
        });
      }
      expect(gap).toBeGreaterThan(0);
    }
  }
);

test("expanded album matches the public artwork, players, side break and credits", () => {
  const observer = window.IntersectionObserver;
  window.IntersectionObserver = jest.fn().mockImplementation(callback => ({
    observe: () => callback([{ isIntersecting: true }]), disconnect: () => {},
  }));
  try {
    const album = (page: React.ReactElement) => {
      const { container, unmount } = render(page);
      fireEvent.click(container.querySelector(".home-album button")!);
      const list = container.querySelector(".home-tracklist")!;
      expect(list.querySelectorAll("video")).toHaveLength(14);
      const html = list.innerHTML;
      unmount();
      return html;
    };
    expect(album(<SelfTitled />)).toEqual(album(<Home />));
  } finally {
    window.IntersectionObserver = observer;
  }
});
