import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import ChordBabel from "./ChordBabel";
import { chordAt, edit, qualities, roots } from "./chordBabelModel";

const grid = () => screen.getByRole("group", { name: "Chord grid" });
const cells = () => within(grid()).getAllByRole("button");
const label = (element: HTMLElement) => element.textContent;
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const sequence = (color: string) => within(screen.getByRole("region", { name: color + " progression" }))
  .getAllByRole("listitem").map(item => label(within(item).getByRole("button")));

test("every spelling and jazz symbol can occur on the two-dimensional chart", () => {
  expect(roots).toEqual("C C♯ D♭ D D♯ E♭ E F F♯ G♭ G G♯ A♭ A A♯ B♭ B".split(" "));
  expect(qualities.map(q => q.symbol + (q.upper ?? ""))).toEqual([
    "", "−", "°", "+", "Δ7", "7", "−7", "°7", "ø7", "−Δ7",
    "6", "−6", "Δ9", "9", "7♭9", "7♯9", "−9", "−11", "Δ7♯11", "7alt",
  ]);
  const names = new Set<string>();
  for (let x = -50; x < 50; x++) {
    for (let y = -50; y < 50; y++) names.add(chordAt(12345, { x, y }).label);
  }
  expect(names.size).toBe(roots.length * qualities.length);
});

test("zooming and two-axis scrolling keep chords and progressions in their original coordinates", () => {
  render(<ChordBabel />);
  const initial = cells();
  const chart = initial.map(label);
  expect(chart).toHaveLength(64);
  fireEvent.click(initial[36]);
  fireEvent.click(initial[37]);
  fireEvent.wheel(grid(), { deltaX: 96, deltaY: -96 });
  expect(label(cells()[43])).toEqual(chart[36]);
  fireEvent.keyDown(window, { key: "ArrowLeft" });
  fireEvent.keyDown(window, { key: "ArrowDown" });
  expect(cells().map(label)).toEqual(chart);
  for (const count of [256, 1024, 4, 16, 64]) {
    press(count + " chords");
    expect(within(grid()).getAllByRole("button", { hidden: true })).toHaveLength(count);
  }
  press("Center");
  expect(cells().map(label)).toEqual(chart);
  expect(sequence("Red")).toEqual(chart.slice(36, 38));
});

test("two colors can share a chord, keep their order, and be edited independently", () => {
  render(<ChordBabel />);
  const buttons = cells();
  const names = buttons.map(label);
  fireEvent.click(buttons[9]);
  fireEvent.click(buttons[2]);
  fireEvent.click(buttons[9]);
  press("Blue progression");
  fireEvent.click(buttons[9]);
  fireEvent.click(buttons[14]);
  expect(sequence("Blue")).toEqual([names[9], names[14]]);
  expect(sequence("Red")).toEqual([names[9], names[2], names[9]]);
  press("Undo");
  expect(sequence("Blue")).toEqual([names[9]]);
  press("Redo");
  press("Clear blue progression");
  expect(screen.queryByRole("region", { name: "Blue progression" })).toBeNull();
  expect(sequence("Red")).toHaveLength(3);
  press("Undo");
  expect(sequence("Blue")).toEqual([names[9], names[14]]);
});

test("one drag adds both ends and a second drag continues without duplicating the junction", () => {
  const a = { x: -12, y: 4 }, b = { x: 0, y: -5 }, c = { x: 3, y: 2 };
  const first = edit({ points: [], past: [], future: [] }, { type: "draw", from: a, to: b });
  const second = edit(first, { type: "draw", from: b, to: c });
  expect(second.points).toEqual([a, b, c]);
  expect(edit(second, { type: "undo" }).points).toEqual([a, b]);
});
