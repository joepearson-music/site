import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import ChordBabel from "./ChordBabel";
import { chordAt, qualities, roots } from "./chordBabelModel";

test("each root can appear with every jazz symbol, including a bare major triad", () => {
  expect(roots).toEqual("C C♯ D♭ D D♯ E♭ E F F♯ G♭ G G♯ A♭ A A♯ B♭ B".split(" "));
  expect(qualities.map(q => q.symbol + (q.upper ?? ""))).toEqual([
    "", "−", "°", "+", "Δ7", "7", "−7", "°7", "ø7", "−Δ7",
    "6", "−6", "Δ9", "9", "7♭9", "7♯9", "−9", "−11", "Δ7♯11", "7alt",
  ]);
  const names = new Set<string>();
  for (let i = -5000; i < 5000; i++) names.add(chordAt(12345, i).label);
  expect(names.size).toBe(roots.length * qualities.length);
});

test("paging back restores the same 48 chords and the marked position", () => {
  render(<ChordBabel />);
  const chart = () => screen.getAllByRole("button").map(button => button.textContent);
  const original = chart();
  expect(original).toHaveLength(48);
  fireEvent.click(screen.getAllByRole("button")[17]);
  fireEvent.keyDown(window, { key: "PageDown" });
  expect(chart()).not.toEqual(original);
  expect(screen.queryByRole("button", { pressed: true })).toBeNull();
  fireEvent.keyDown(window, { key: "PageUp" });
  expect(chart()).toEqual(original);
  expect(screen.getByRole("button", { pressed: true })).toBe(screen.getAllByRole("button")[17]);
});

test("scrolling recycles the viewport without losing earlier rows", () => {
  render(<ChordBabel />);
  const view = screen.getByRole("main");
  const start = view.scrollTop;
  const original = view.textContent;
  fireEvent.scroll(view, { target: { scrollTop: start * 2 } });
  expect(view.scrollTop).toBe(start);
  expect(view.textContent).not.toEqual(original);
  fireEvent.scroll(view, { target: { scrollTop: 0 } });
  expect(view.scrollTop).toBe(start);
  expect(view.textContent).toEqual(original);
  expect(screen.getAllByRole("button")).toHaveLength(48);
});
