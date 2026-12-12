import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "../../App";
import { midiToFrequency, pitchClass, pitchName, spokenPitchName } from "./fingerboardModel";

const originalAudio = window.AudioContext;
const start = jest.fn();
const frequency = jest.fn();
const cancel = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  // jsdom has no audio device. Observe the Web Audio calls made by real buttons.
  Object.defineProperty(window, "AudioContext", {
    configurable: true,
    value: class {
      currentTime = 0;
      state = "running";
      createOscillator() {
        return {
          frequency: { setValueAtTime: frequency },
          start, stop: jest.fn(), connect: jest.fn(), disconnect: jest.fn(),
        };
      }
      createGain() {
        return {
          gain: {
            value: 0.12, setValueAtTime: jest.fn(), linearRampToValueAtTime: jest.fn(),
            cancelScheduledValues: cancel,
          },
          connect: jest.fn(), disconnect: jest.fn(),
        };
      }
      close() { return Promise.resolve(); }
    },
  });
});

afterEach(() => {
  Object.defineProperty(window, "AudioContext", { configurable: true, value: originalAudio });
  window.history.replaceState({}, "", "/");
});

function renderBoard(path = "/backstage/violin") {
  window.history.replaceState({}, "", path);
  render(<App />);
}

const tunings = [
  { name: "Violin", slug: "violin", open: [55, 62, 69, 76] },
  { name: "Viola", slug: "viola", open: [48, 55, 62, 69] },
  { name: "Cello", slug: "cello", open: [36, 43, 50, 57] },
  { name: "Guitar", slug: "fretboard", open: [40, 45, 50, 55, 59, 64] },
];

test.each(tunings)("$name plays every pitch and links to the other boards", ({ name, slug, open }) => {
  renderBoard(`/backstage/${slug}`);
  const board = screen.getByRole("group", { name: `${name} strings, open to one octave` });
  const readout = screen.getByRole("status");
  const keys = within(board).getAllByRole("button");
  expect(keys).toHaveLength(open.length * 13);
  expect(start).not.toHaveBeenCalled();
  keys.forEach((key, index) => {
    const openMidi = open[Math.floor(index / 13)];
    const midi = openMidi + index % 13;
    const string = name === "Guitar" ? pitchName(openMidi) : pitchClass(openMidi);
    expect(key).toHaveAccessibleName(`${spokenPitchName(midi)}, ${string} string`);
    fireEvent.click(key);
    expect(frequency).toHaveBeenLastCalledWith(midiToFrequency(midi), 0);
    expect(key).toHaveAttribute("aria-pressed", "true");
    expect(readout).toHaveTextContent(`${Number(midiToFrequency(midi).toFixed(2))} Hz`);
    expect(readout).toHaveTextContent(`${string} string`);
  });
  expect(start).toHaveBeenCalledTimes(open.length * 13);
  for (const other of tunings.filter(tuning => tuning.name !== name)) {
    expect(screen.getByRole("link", { name: other.name })).toHaveAttribute("href", other.name==="Guitar"?"/backstage/fretboard":`/backstage/fretboard?instrument=${other.slug}`);
  }
});

test("switching instruments resets selection and replay to the new open A", () => {
  renderBoard("/viola");
  expect(window.location.pathname).toBe("/backstage/fretboard");
  expect(window.location.search).toBe("?instrument=viola");
  fireEvent.click(screen.getByRole("button", { name: "C 3, C string" }));
  fireEvent.click(screen.getByRole("link", { name: "Cello" }));
  expect(screen.getByRole("status")).toHaveTextContent("Open A string");
  fireEvent.click(screen.getByRole("button", { name: "Play A3 again" }));
  expect(frequency).toHaveBeenLastCalledWith(220, 0);
  fireEvent.click(screen.getByRole("link", { name: "Violin" }));
  fireEvent.click(screen.getByRole("button", { name: "Play A4 again" }));
  expect(frequency).toHaveBeenLastCalledWith(440, 0);
});

test("A5 can be retriggered on the E string after its unison on the A string", () => {
  renderBoard();
  const aOnA = screen.getByRole("button", { name: "A 5, A string" });
  const aOnE = screen.getByRole("button", { name: "A 5, E string" });
  fireEvent.click(aOnA);
  fireEvent.click(aOnE);
  fireEvent.click(aOnE);
  expect(start).toHaveBeenCalledTimes(3);
  expect(cancel).toHaveBeenCalledTimes(2);
  expect(frequency).toHaveBeenLastCalledWith(880, 0);
  expect(aOnA).toHaveAttribute("aria-pressed", "false");
  expect(aOnE).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("status")).toHaveTextContent("880 Hz");
});

test("respelling an accidental leaves playback and octave highlighting in sync", () => {
  renderBoard();
  fireEvent.click(screen.getByRole("button", { name: "Octaves" }));
  fireEvent.click(screen.getByRole("button", { name: "A sharp 5, E string" }));
  fireEvent.click(screen.getByRole("button", { name: "Flats" }));
  const otherOctave = screen.getByRole("button", { name: "B flat 4, A string" });
  expect(otherOctave).toHaveAttribute("data-dim", "false");
  expect(screen.getByRole("button", { name: "B 4, A string" })).toHaveAttribute("data-dim", "true");
  expect(screen.getByRole("status")).toHaveTextContent("B♭5");
  fireEvent.click(otherOctave);
  expect(frequency).toHaveBeenLastCalledWith(midiToFrequency(70), 0);
});

test("guitar uses parallel strings, labels each fret, and switches to cello", () => {
  renderBoard("/backstage/fretboard");
  const board = screen.getByRole("group", { name: "Guitar strings, open to one octave" });
  const svg = board.querySelector("svg")!;
  const lines = Array.from(svg.querySelectorAll("line")).filter(line => line.getAttribute("x1") !== line.getAttribute("x2"));
  expect(lines).toHaveLength(6);
  for (const line of lines) expect(line.getAttribute("y1")).toBe(line.getAttribute("y2"));
  const fretWires = Array.from(svg.querySelectorAll("line")).filter(line => line.getAttribute("x1") === line.getAttribute("x2"));
  expect(fretWires).toHaveLength(13);
  const low = screen.getByRole("button", { name: "E 2, E2 string" });
  const high = screen.getByRole("button", { name: "E 4, E4 string" });
  expect(parseFloat(low.style.top)).toBeGreaterThan(parseFloat(high.style.top));
  fireEvent.click(screen.getByRole("button", { name: "E 5, E4 string" }));
  expect(screen.getByRole("status")).toHaveTextContent("E4 string · Fret 12");
  fireEvent.click(screen.getByRole("link", { name: "Cello" }));
  fireEvent.click(screen.getByRole("button", { name: "Play A3 again" }));
  expect(frequency).toHaveBeenLastCalledWith(220, 0);
  fireEvent.click(screen.getByRole("link", { name: "Guitar" }));
  fireEvent.click(screen.getByRole("button", { name: "Play A2 again" }));
  expect(frequency).toHaveBeenLastCalledWith(110, 0);
});

test("unified page preserves root and scale when switching instruments", () => {
  renderBoard("/backstage/violin");
  fireEvent.click(screen.getByRole("button", { name: "Scale" }));
  fireEvent.change(screen.getByLabelText("Root"), { target: { value: "E♭" } });
  fireEvent.change(screen.getByLabelText("Scale"), { target: { value: "harmonic minor" } });
  expect(document.querySelectorAll('[data-overlay="true"]')).toHaveLength(15);
  expect(document.querySelectorAll('[data-root="true"]')).toHaveLength(3);
  fireEvent.click(screen.getByRole("link", { name: "Cello" }));
  expect(window.location.pathname).toBe("/backstage/fretboard");
  expect(screen.getByLabelText("Root")).toHaveValue("E♭");
  expect(screen.getByLabelText("Scale")).toHaveValue("harmonic minor");
  expect(document.querySelectorAll('[data-overlay="true"]')).toHaveLength(15);
  expect(Array.from(document.querySelectorAll('[data-root="true"]')).every(n=>n.textContent==="E♭")).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Chord" }));
  fireEvent.change(screen.getByLabelText("Chord"), { target: { value: "dominant seventh sharp nine" } });
  const notes = Array.from(document.querySelectorAll('[data-overlay="true"]')).map(n=>n.textContent);
  expect(notes.sort()).toEqual(["E♭","3","♭7","♯9"].sort());
  fireEvent.click(screen.getByRole("link", { name: "Guitar" }));
  expect(screen.getByLabelText("Chord")).toHaveValue("dominant seventh sharp nine");
  expect(screen.queryByLabelText("CAGED")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Scale" }));
  fireEvent.change(screen.getByLabelText("Notes per string"), { target: { value: "2" } });
  expect(document.querySelectorAll('[data-overlay="true"]')).toHaveLength(8);
});
