import { useEffect, useRef, useState } from "react";
import { Pitch } from "./pitch";

// Only one run at a time. Switching questions cancels any queued pitches.
export function useScalePlayer(
  notes: Pitch[],
  playNote: (midi: number, id: string, duration?: number) => void,
  stopNotes: () => void,
) {
  const [playing, setPlaying] = useState<number>();
  const pending = useRef<number>();
  function cancel() {
    window.clearTimeout(pending.current);
    pending.current = undefined;
    setPlaying(undefined);
    stopNotes();
  }
  useEffect(() => {
    setPlaying(undefined);
    return () => {
      if (pending.current !== undefined) {
        window.clearTimeout(pending.current);
        pending.current = undefined;
        stopNotes();
      }
    };
  }, [notes, stopNotes]);
  function toggle() {
    if (playing !== undefined) {
      cancel();
      return;
    }
    function tick(index: number) {
      const note = notes[index];
      setPlaying(note?.midi);
      if (!note) {
        pending.current = undefined;
        return;
      }
      playNote(note.midi, String(note.midi), 0.35);
      pending.current = window.setTimeout(() => tick(index + 1), 375);
    }
    tick(0);
  }
  return { playing, toggle };
}
