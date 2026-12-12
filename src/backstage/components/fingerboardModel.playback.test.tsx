import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import App from "../../App";
import { midiToFrequency, pitchClass, spokenPitchName } from "./fingerboardModel";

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
  { name: "Violin", open: [55, 62, 69, 76] },
  { name: "Viola", open: [48, 55, 62, 69] },
  { name: "Cello", open: [36, 43, 50, 57] },
];

test.each(tunings)("$name plays and identifies all 52 pitches and links to the other boards", ({ name, open }) => {
  renderBoard(`/backstage/${name.toLowerCase()}`);
  const board = screen.getByRole("group", { name: `${name} strings, open to one octave` });
  const readout = screen.getByRole("status");
  const keys = within(board).getAllByRole("button");
  expect(keys).toHaveLength(52);
  expect(start).not.toHaveBeenCalled();
  keys.forEach((key, index) => {
    const openMidi = open[Math.floor(index / 13)];
    const midi = openMidi + index % 13;
    const string = pitchClass(openMidi);
    expect(key).toHaveAccessibleName(`${spokenPitchName(midi)}, ${string} string`);
    fireEvent.click(key);
    expect(frequency).toHaveBeenLastCalledWith(midiToFrequency(midi), 0);
    expect(key).toHaveAttribute("aria-pressed", "true");
    expect(readout).toHaveTextContent(`${Number(midiToFrequency(midi).toFixed(2))} Hz`);
    expect(readout).toHaveTextContent(`${string} string`);
  });
  expect(start).toHaveBeenCalledTimes(52);
  for (const other of tunings.filter(tuning => tuning.name !== name)) {
    expect(screen.getByRole("link", { name: other.name })).toHaveAttribute("href", `/backstage/${other.name.toLowerCase()}`);
  }
});

test("switching instruments resets selection and replay to the new open A", () => {
  renderBoard("/viola");
  expect(window.location.pathname).toBe("/backstage/viola");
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
  fireEvent.click(screen.getByRole("switch"));
  fireEvent.click(screen.getByRole("button", { name: "A sharp 5, E string" }));
  fireEvent.click(screen.getByRole("button", { name: "Flats" }));
  const otherOctave = screen.getByRole("button", { name: "B flat 4, A string" });
  expect(otherOctave).toHaveAttribute("data-dim", "false");
  expect(screen.getByRole("button", { name: "B 4, A string" })).toHaveAttribute("data-dim", "true");
  expect(screen.getByRole("status")).toHaveTextContent("B♭5");
  fireEvent.click(otherOctave);
  expect(frequency).toHaveBeenLastCalledWith(midiToFrequency(70), 0);
});
