import React from "react";
import { fireEvent, render } from "@testing-library/react";
import Home from "../../pages/Home";
import { measure, offset, pose, wrap } from "./cylinder";
import { sections } from "./content";
import SelfTitled from "./SelfTitled";

test("the preview has three ordered programs and a separate album", () => {
  expect(sections.map(section => [section.title, ...section.items.map(item => item.title)])).toEqual([
    ["Conducting", "Mozart 38", "Egmont Overture", "St. Paul's Suite", "Veni Creator Spiritus", "Canzone X", "Fractal"],
    ["Piano", "Lust for Life", "Sassafrass", "Persistence of Time", "Upcoming Piano Album (Teaser)"],
    ["Booking", "Studio Recording", "Live Piano", "DJ Set", "Piano & DJ"],
  ]);
});

test("wrapping uses the shortest distance even across zero", () => {
  expect(wrap(-1, 6)).toBe(5);
  expect(offset(5, 6)).toBe(-1);
  expect(offset(-5.5, 6)).toBe(0.5);
});

test.each([320, 375, 390, 430, 599, 600, 768, 1023, 1024, 1440, 1600])(
  "convex arc and separation at %ipx", width => {
    for (const n of [4, 6]) {
      const g = measure(width, n);
      const center = pose(g, 0);
      const side = pose(g, 1);
      expect(g.sides).toBe(width >= 1024 && n >= 5 ? 2 : 1);
      expect(center.width / center.height).toBeCloseTo(16 / 9);
      expect(center.rounding).toBe(0);
      expect(side.rounding).toBe(50);
      expect(side.width).toBeCloseTo(side.height);
      expect(side.z).toBeLessThan(center.z);
      expect(pose(g, 2).z).toBeLessThan(side.z);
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
