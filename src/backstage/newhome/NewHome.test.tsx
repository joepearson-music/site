import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import NewHome from "./NewHome";
import { offset, wrap } from "./cylinder";
import { sections } from "./content";

test.each([3, 4, 7, 14])("the %i-item ring wraps in both directions", count => {
  expect(wrap(-1, count)).toBe(count - 1);
  expect(wrap(count, count)).toBe(0);
  expect(offset(count - 1, count)).toBe(-1);
  expect(offset(1 - count, count)).toBe(1);
  expect(offset(0.25 - count, count)).toBeCloseTo(0.25);
});

test("the debut uses the fourteen original files in sleeve order", () => {
  const album = sections.find(section => section.id === "album")!;
  expect(album.items.map(item => item.link)).toEqual([
    "ifsilence", "protium", "water", "asingle", "sassafrass", "fractal", "freewillfinal",
    "movingforward", "ydkmn", "iammmw", "day_tripper", "bachcello", "likemonk", "TTrolley",
  ].map(id => id + ".mp4"));
});

test("reduced motion shows every item, defers players and preserves package choice", () => {
  const match = window.matchMedia;
  const show = HTMLDialogElement.prototype.showModal;
  const close = HTMLDialogElement.prototype.close;
  window.matchMedia = jest.fn().mockReturnValue({
    matches: true, addEventListener: jest.fn(), removeEventListener: jest.fn(),
  });
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  try {
    const { container, unmount } = render(<NewHome />);
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
    expect(screen.getAllByRole("link", { name: /^(Conducting|Piano|Album)$/ })).toHaveLength(3);
    expect(container.querySelector(".jp-cylinder, video, iframe")).toBeNull();
    for (const section of sections) {
      const deck = screen.getByRole("region", { name: section.title });
      expect(within(deck).getAllByRole("button")).toHaveLength(section.items.length);
    }
    fireEvent.click(screen.getByRole("button", { name: /Play Egmont Overture/ }));
    expect(screen.getByTitle("Egmont Overture")).toHaveAttribute("src", expect.stringContaining("DEywH2kTPhk"));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(container.querySelector("iframe")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Check my date for DJ set/ }));
    const form = screen.getByRole("form", { name: "Booking inquiry" });
    expect(form).toHaveAttribute("name", "dj-booking");
    expect(within(form).getByLabelText("Package")).toHaveValue("DJ");
    unmount();
    expect(document.querySelector('meta[name="robots"]')).toBeNull();
  } finally {
    window.matchMedia = match;
    HTMLDialogElement.prototype.showModal = show;
    HTMLDialogElement.prototype.close = close;
  }
});
