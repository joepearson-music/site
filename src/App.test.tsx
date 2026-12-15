import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "./App";

beforeEach(() => {
  jest.spyOn(window, "scrollTo").mockImplementation(() => {});
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("the main navigation opens the three public pages without Backstage links", () => {
  render(<App />);
  const nav = within(screen.getByRole("navigation", { name: "Main navigation" }));
  expect(nav.getAllByRole("link").map(link => link.textContent)).toEqual(["Home", "About", "Resume"]);

  for (const [label, path, heading] of [
    ["Home", "/", "Lust for Life"],
    ["About", "/about", "About Me"],
    ["Resume", "/resume", "Current Resume"],
  ]) {
    const link = nav.getByRole("link", { name: label });
    fireEvent.click(link);
    expect(window.location.pathname).toBe(path);
    expect(link).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
    expect(document.querySelector('a[href^="/backstage"], meta[name="robots"]')).toBeNull();
  }

  expect(screen.getByRole("article", { name: "Current Resume" })).toHaveClass("resume-container");
});

test.each([
  ["/backstage/redesign", "/", "Lust for Life"],
  ["/backstage/redesign/about", "/about", "About Me"],
])("retired link %s opens its public page", (oldPath, target, heading) => {
  window.history.replaceState(null, "", oldPath);
  render(<App />);
  expect(window.location.pathname).toBe(target);
  expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
});
