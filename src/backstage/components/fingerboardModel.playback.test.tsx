import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import BackstageViolinPage from "./BackstageViolinPage";
import { getFingerboardNotes, INSTRUMENTS, midiToFrequency } from "./fingerboardModel";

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
});

function renderViolin() {
  render(<MemoryRouter><BackstageViolinPage /></MemoryRouter>);
}

test("every playable position starts its own correctly tuned tone", () => {
  renderViolin();
  const board = screen.getByRole("group", { name: /violin strings/i });
  const keys = within(board).getAllByRole("button");
  expect(keys).toHaveLength(52);
  expect(start).not.toHaveBeenCalled();
  getFingerboardNotes(INSTRUMENTS.violin).flat().forEach((note, index) => {
    expect(keys[index]).toHaveAccessibleName(note.accessibilityLabel);
    fireEvent.click(keys[index]);
    expect(frequency).toHaveBeenLastCalledWith(midiToFrequency(note.midi), 0);
    expect(keys[index]).toHaveAttribute("aria-pressed", "true");
  });
  expect(start).toHaveBeenCalledTimes(52);
});

test("A5 can be retriggered on the E string after its unison on the A string", () => {
  renderViolin();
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
  renderViolin();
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
